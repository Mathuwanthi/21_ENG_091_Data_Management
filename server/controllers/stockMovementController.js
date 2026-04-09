import StockMovement from "../models/StockMovement.js";
import Customer from "../models/Customer.js";

export const createMultipleStockMovements = async (req, res) => {
  try {
    const { customerId, products } = req.body;

    if (!customerId || !products || !products.length) {
      return res.status(400).json({ success: false, error: "All fields are required" });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ success: false, error: "Customer not found" });

    // Create a single stock movement for the customer with all products
    const stockMovement = new StockMovement({
      customer: customerId,
      products: products.map((item) => ({
        product: item.product,
        returnRate: Number(item.returnRate),
        returnQuantity: Number(item.returnQuantity),
      })),
    });

    await stockMovement.save();

    return res.status(201).json({ success: true, stockMovement });
  } catch (err) {
    console.error("Error creating stock movements:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

// Get all stock movements
export const getStockMovements = async (req, res) => {
  try {
    const stockMovements = await StockMovement.find()
      .populate("customer", "name")
      .populate("products.product", "name"); // <-- important fix

    return res.status(200).json({ success: true, stockMovements });
  } catch (error) {
    console.error("Error fetching stock movements:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Delete stock movement
export const deleteStockMovement = async (req, res) => {
  try {
    const id = req.params.id;
    await StockMovement.findByIdAndDelete(id);
    return res.status(200).json({ success: true, message: "Stock movement deleted successfully" });
  } catch (error) {
    console.error("Error deleting stock movement:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};
