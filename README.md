# Stock Master

A full stack inventory and customer management system with an integrated AI-powered customer trustability scoring model.

---

## Overview

Stock Master is a web application built for distributors to manage inventory, transactions, payments, and returns. It uses a machine learning model to score and rank customers based on their trustability, so when stock is limited, businesses can prioritize supplying their most reliable customers first.

## Customer Trustability Model

### Why Not Standard RFM?

Traditional customer scoring models used in retail are based on **RFM — Recency, Frequency, and Monetary value**. While effective for retail, RFM alone cannot capture the complexity of a **distributor-customer relationship**, where:

- Customers purchase in **bulk quantities**
- **Product returns** are common and affect reliability
- **Credit/later payments** are acceptable

### Extended Model

To address this, we extended the standard RFM model with **3 additional features** specifically suited to the distributor context:

| Feature | Description |
|---|---|
| `Recency` | Days since last purchase |
| `Frequency` | How frequently customers buy |
| `Monetary` | How much customers spend |
| `Outstanding Balance` | Payment due |
| `Return rate` | How frequently customers return goods|
| `Loyalty years` | How long they have been connected with the business |

## Tech Stack
### Frontend
- **React** (Vite)
- **Tailwind CSS**

### Backend
- **Node.js** with **Express**
- **MongoDB** with **Mongoose**

### Machine Learning
- **Python** with **Flask**
- **scikit-learn** 
