# Customer Trustability Scoring API 
from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import joblib
import json
import os
from functools import wraps

app = Flask(__name__)

CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:5173", "http://localhost:3000"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'trustability_model.pkl')
SCALER_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'feature_scaler.pkl')
CONFIG_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'model_config.json')

# Return Frequency Penalty 
RETURN_PENALTY_ENABLED = False  
RETURN_FREQUENCY_THRESHOLD = 0.5  
RETURN_PENALTY_MULTIPLIER = 3.0  
MAX_RETURN_PENALTY = 30.0  

# Outstanding Balance Penalty 
OUTSTANDING_PENALTY_ENABLED = False 
OUTSTANDING_THRESHOLD = 50000.0  
OUTSTANDING_PENALTY_MULTIPLIER = 20.0  
MAX_OUTSTANDING_PENALTY = 40.0

try:
    model = joblib.load(MODEL_PATH)
    scaler = joblib.load(SCALER_PATH)
    with open(CONFIG_PATH, 'r') as f:
        model_config = json.load(f)
    print("Model and scaler loaded successfully!")
except Exception as e:
    print(f"Error loading model: {e}")
    model = None
    scaler = None
    model_config = {}


def calculate_features_from_transactions(transactions, analysis_date=None, total_due=None):
    if not transactions:
        return None
    
    df = pd.DataFrame(transactions)
    df['date'] = pd.to_datetime(df['date'])
    
    if analysis_date:
        analysis_dt = pd.to_datetime(analysis_date)
    else:
        analysis_dt = datetime.now()
    
    purchases = df[df['purchase'] == 1]
    payments = df[df['payment'] == 1]
    returns = df[df['return'] == 1]
    
    if len(purchases) == 0:
        return None
    
    # Recency 
    last_purchase_date = purchases['date'].max()
    recency_days = (analysis_dt - last_purchase_date).days
    
    # Frequency
    date_range = (purchases['date'].max() - purchases['date'].min()).days
    date_range_months = max(1, date_range / 30.44)  # Minimum 1 month
    frequency_per_month = len(purchases) / date_range_months
    
    # Monetary
    total_purchase_value = purchases['amount'].sum()
    avg_monthly_monetary = total_purchase_value / date_range_months
    
    # Outstanding
    if total_due is not None:
        outstanding = total_due
    else:
        total_payments = payments['amount'].sum() if len(payments) > 0 else 0
        total_returns = returns['amount'].sum() if len(returns) > 0 else 0
        outstanding = total_purchase_value - total_payments - total_returns
    
    # Return rate
    total_returns_amount = returns['amount'].sum() if len(returns) > 0 else 0
    return_rate = (total_returns_amount / total_purchase_value * 100) if total_purchase_value > 0 else 0
    
    # Loyalty years 
    joined_year = df['joined_year'].iloc[0] if 'joined_year' in df.columns else 2024
    loyalty_years = analysis_dt.year - joined_year
    
    return {
        'recency_days': float(recency_days),
        'frequency_per_month': float(frequency_per_month),
        'avg_monthly_monetary': float(avg_monthly_monetary),
        'outstanding': float(outstanding),
        'return_rate': float(return_rate),
        'loyalty_years': float(loyalty_years)
    }


def predict_trustability_score(features):
    if model is None or scaler is None:
        raise Exception("Model not loaded")
    
    feature_order = model_config.get('features', [
        'recency_days', 'frequency_per_month', 'avg_monthly_monetary',
        'outstanding', 'return_rate', 'loyalty_years'
    ])
    
    feature_values = [features[f] for f in feature_order]
    feature_array = np.array([feature_values])
    
    feature_scaled = scaler.transform(feature_array)
    
    base_score = model.predict(feature_scaled)[0]
    base_score = max(0, min(100, base_score))
    
    return_rate = features.get('return_rate', 0)
    frequency_per_month = features.get('frequency_per_month', 0)
    
    penalty_result = apply_return_frequency_penalty(base_score, return_rate, frequency_per_month)
    
    outstanding = features.get('outstanding', 0)
    outstanding_result = apply_outstanding_penalty(penalty_result['adjusted_score'], outstanding)
    
    final_score = outstanding_result['adjusted_score']

    return {
        'base_score': float(base_score),
        'adjusted_score': float(final_score),
        'final_score': float(final_score),
        'return_rate': float(return_rate),
        'return_frequency': float(penalty_result['return_frequency']),
        'return_penalty': float(penalty_result['penalty_applied']),
        'outstanding_penalty': float(outstanding_result['penalty_applied'])
    }



def apply_return_frequency_penalty(base_score, return_rate, frequency_per_month):
    if not RETURN_PENALTY_ENABLED:
        return {
            'adjusted_score': base_score,
            'return_frequency': 0,
            'penalty_applied': 0
        }
    
    return_frequency = (return_rate / 100) * frequency_per_month
    
    if return_frequency <= RETURN_FREQUENCY_THRESHOLD:
        return {
            'adjusted_score': base_score,
            'return_frequency': return_frequency,
            'penalty_applied': 0
        }
    
    # Calculate penalty 
    penalty = return_frequency * RETURN_PENALTY_MULTIPLIER
    penalty = min(penalty, MAX_RETURN_PENALTY)
    
    adjusted_score = base_score - penalty
    adjusted_score = max(0, min(100, adjusted_score))
    
    return {
        'adjusted_score': adjusted_score,
        'return_frequency': return_frequency,
        'penalty_applied': penalty
    }


def apply_outstanding_penalty(base_score, outstanding):
    if not OUTSTANDING_PENALTY_ENABLED:
        return {
            'adjusted_score': base_score,
            'penalty_applied': 0
        }

    if outstanding <= OUTSTANDING_THRESHOLD:
        return {
            'adjusted_score': base_score,
            'penalty_applied': 0
        }
    
    excess_ratio = (outstanding - OUTSTANDING_THRESHOLD) / OUTSTANDING_THRESHOLD
    penalty = excess_ratio * OUTSTANDING_PENALTY_MULTIPLIER
    
    penalty = min(penalty, MAX_OUTSTANDING_PENALTY)
    
    adjusted_score = base_score - penalty
    adjusted_score = max(0, min(100, adjusted_score))

    return {
        'adjusted_score': adjusted_score,
        'penalty_applied': penalty
    }


def assign_segment(score):
    # Assign customer segment based on trustability score
    if score >= 75:
        return 'A - Premium'
    elif score >= 60:
        return 'B - Gold'
    elif score >= 45:
        return 'C - Silver'
    elif score >= 30:
        return 'D - Bronze'
    else:
        return 'E - At Risk'


def handle_errors(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({
                "success": False,
                "error": str(e),
                "message": "An error occurred while processing your request"
            }), 500
    return decorated_function


# API Endpoints
@app.route('/', methods=['GET'])
def index():
    """Root endpoint - API Info"""
    return jsonify({
        "service": "Customer Trustability Scoring API",
        "version": "1.0",
        "status": "running",
        "documentation": {
            "health_check": "GET /api/health",
            "model_info": "GET /api/model/info",
            "predict_single": "POST /api/predict/single",
            "predict_batch": "POST /api/predict/batch"
        },
        "message": "Welcome! Use the endpoints above to interact with the model."
    })


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "success": True,
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "service": "Customer Trustability Scoring API",
        "model_loaded": model is not None
    })


@app.route('/api/model/info', methods=['GET'])
@handle_errors
def get_model_info():
    """Get model information and configuration"""
    if not model_config:
        return jsonify({
            "success": False,
            "error": "Model configuration not available"
        }), 404
    
    return jsonify({
        "success": True,
        "data": {
            "model_name": model_config.get("model_name"),
            "model_type": model_config.get("model_type"),
            "training_date": model_config.get("training_date"),
            "features": model_config.get("features"),
            "feature_weights": model_config.get("feature_weights"),
            "performance_metrics": model_config.get("performance_metrics"),
            "training_data": model_config.get("training_data")
        }
    })


@app.route('/api/calculate-features', methods=['POST'])
@handle_errors
def calculate_features():
    data = request.get_json()
    
    if not data or 'transactions' not in data:
        return jsonify({
            "success": False,
            "error": "Missing 'transactions' in request body"
        }), 400
    
    transactions = data['transactions']
    analysis_date = data.get('analysis_date', None)
    
    if not transactions or len(transactions) == 0:
        return jsonify({
            "success": False,
            "error": "No transactions provided"
        }), 400
    
    # Calculate features
    features = calculate_features_from_transactions(transactions, analysis_date)
    
    if features is None:
        return jsonify({
            "success": False,
            "error": "Unable to calculate features (no purchases found)"
        }), 400
    
    return jsonify({
        "success": True,
        "data": {
            "features": features
        }
    })


@app.route('/api/predict/single', methods=['POST'])
@handle_errors
def predict_single():
    data = request.get_json()
    
    if not data:
        return jsonify({
            "success": False,
            "error": "No data provided"
        }), 400
    
    if 'features' in data:
        features = data['features']
        
        # Validate features
        required_features = ['recency_days', 'frequency_per_month', 'avg_monthly_monetary',
                           'outstanding', 'return_rate', 'loyalty_years']
        
        if not all(f in features for f in required_features):
            return jsonify({
                "success": False,
                "error": f"Missing required features. Required: {required_features}"
            }), 400
    
    elif 'transactions' in data:
        transactions = data['transactions']
        analysis_date = data.get('analysis_date', None)
        
        features = calculate_features_from_transactions(transactions, analysis_date)
        
        if features is None:
            return jsonify({
                "success": False,
                "error": "Unable to calculate features from transactions"
            }), 400
    
    else:
        return jsonify({
            "success": False,
            "error": "Must provide either 'features' or 'transactions'"
        }), 400
    
    score_result = predict_trustability_score(features)
    segment = assign_segment(score_result['final_score'])
    
    response_data = {
        "features": features,
        "base_score": score_result['base_score'],
        "trustability_score": round(score_result['final_score'], 2),
        "segment": segment,
        "return_penalty": {
            "return_rate": score_result['return_rate'],
            "return_frequency": round(score_result['return_frequency'], 2),
            "penalty_applied": round(score_result['return_penalty'], 2)
        },
        "outstanding_penalty": score_result['outstanding_penalty'],
        "prediction_date": datetime.now().isoformat()
    }
    
    if 'customer_id' in data:
        response_data['customer_id'] = data['customer_id']
    if 'customer_name' in data:
        response_data['customer_name'] = data['customer_name']
    
    return jsonify({
        "success": True,
        "data": response_data
    })


@app.route('/api/predict/batch', methods=['POST'])
@handle_errors
def predict_batch():
    data = request.get_json()
    
    if not data or 'customers' not in data:
        return jsonify({
            "success": False,
            "error": "Missing 'customers' in request body"
        }), 400
    
    customers = data['customers']
    analysis_date = data.get('analysis_date', None)
    
    if not customers or len(customers) == 0:
        return jsonify({
            "success": False,
            "error": "No customers provided"
        }), 400
    
    results = []
    errors = []
    
    for idx, customer in enumerate(customers):
        try:
            customer_id = customer.get('customer_id', f'Unknown_{idx}')
            customer_name = customer.get('customer_name', 'Unknown')
            transactions = customer.get('transactions', [])
            total_due = customer.get('total_due', None)  
            
            features = calculate_features_from_transactions(transactions, analysis_date, total_due)
            
            if features is None:
                errors.append({
                    "customer_id": customer_id,
                    "error": "No purchases found"
                })
                continue
            
            score_result = predict_trustability_score(features)
            segment = assign_segment(score_result['final_score'])
            
            results.append({
                "customer_id": customer_id,
                "customer_name": customer_name,
                "features": features,
                "base_score": round(score_result['base_score'], 2),
                "trustability_score": round(score_result['final_score'], 2),
                "segment": segment,
                "return_penalty": {
                    "return_rate": score_result['return_rate'],
                    "return_frequency": round(score_result['return_frequency'], 2),
                    "penalty_applied": round(score_result['return_penalty'], 2)
                },
                "outstanding_penalty": score_result['outstanding_penalty']
            })
            
        except Exception as e:
            errors.append({
                "customer_id": customer.get('customer_id', f'Unknown_{idx}'),
                "error": str(e)
            })
    
    results.sort(key=lambda x: x['trustability_score'], reverse=True)
    
    # Add rank
    for rank, result in enumerate(results, 1):
        result['rank'] = rank
    
    return jsonify({
        "success": True,
        "data": {
            "customers": results,
            "total_processed": len(results),
            "total_errors": len(errors),
            "errors": errors if errors else None
        }
    })


@app.route('/api/predict/from-csv', methods=['POST'])
@handle_errors
def predict_from_csv():

    data = request.get_json()
    
    if not data or 'csv_path' not in data:
        return jsonify({
            "success": False,
            "error": "Missing 'csv_path' in request body"
        }), 400
    
    csv_path = data['csv_path']
    analysis_date = data.get('analysis_date', None)
    
    if not os.path.exists(csv_path):
        return jsonify({
            "success": False,
            "error": f"CSV file not found: {csv_path}"
        }), 404
    
    df = pd.read_csv(csv_path)
    
    results = []
    
    for customer_id in df['customer_id'].unique():
        customer_data = df[df['customer_id'] == customer_id]
        customer_name = customer_data['customer'].iloc[0] if 'customer' in customer_data.columns else 'Unknown'
        
        transactions = customer_data.to_dict('records')
        
        # Calculate features
        features = calculate_features_from_transactions(transactions, analysis_date)
        
        if features is None:
            continue
        
        # Predict score
        score_result = predict_trustability_score(features)
        segment = assign_segment(score_result['final_score'])
        
        results.append({
            "customer_id": customer_id,
            "customer_name": customer_name,
            "features": features,
            "base_score": round(score_result['base_score'], 2),
            "trustability_score": round(score_result['final_score'], 2),
            "segment": segment,
            "return_penalty": {
                "return_rate": score_result['return_rate'],
                "return_frequency": round(score_result['return_frequency'], 2),
                "penalty_applied": round(score_result['penalty_applied'], 2)
            }
        })
    
    results.sort(key=lambda x: x['trustability_score'], reverse=True)
    
    # Add rank
    for rank, result in enumerate(results, 1):
        result['rank'] = rank
    
    return jsonify({
        "success": True,
        "data": {
            "customers": results,
            "total_customers": len(results)
        }
    })


@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "success": False,
        "error": "Endpoint not found"
    }), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        "success": False,
        "error": "Internal server error"
    }), 500


if __name__ == '__main__':
    print("CUSTOMER TRUSTABILITY SCORING API SERVER")
    print(f"\n Starting Flask API server")
    print(f" Model path: {MODEL_PATH}")
    print(f" Scaler path: {SCALER_PATH}")
    print(f" Config path: {CONFIG_PATH}")
    
    if os.path.exists(MODEL_PATH):
        print(f"Model file found")
    else:
        print(f"Model file not found!")
    
    if os.path.exists(SCALER_PATH):
        print(f"Scaler file found")
    else:
        print(f"Scaler file not found!")
    
    if os.path.exists(CONFIG_PATH):
        print(f"Config file found")
        if model_config:
            print(f"\n Model Info:")
            print(f"   Model: {model_config.get('model_name', 'Unknown')}")
            print(f"   Type: {model_config.get('model_type', 'Unknown')}")
            print(f"   Training Date: {model_config.get('training_date', 'Unknown')}")
            print(f"   Test R²: {model_config.get('performance_metrics', {}).get('test_r2', 'N/A')}")
    else:
        print(f"Config file not found!")
    
    print(f"\n API will be available at: http://localhost:5001")
    print(f"\n Available endpoints:")
    print(f"   GET  /api/health")
    print(f"   GET  /api/model/info")
    print(f"   POST /api/calculate-features")
    print(f"   POST /api/predict/single")
    print(f"   POST /api/predict/batch")
    print(f"   POST /api/predict/from-csv")
    
    app.run(host='0.0.0.0', port=5001, debug=True)
