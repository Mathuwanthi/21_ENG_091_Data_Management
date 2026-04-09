import Product from "../models/Product.js";
import { checkLowStockAndNotify } from "../utils/stockAlerts.js";

export const createProduct = async (req, res) => {
  try {
    const { name, category, unitPrice, reorderLevel, returnQuantity, batches } = req.body;

    if (!batches || batches.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one batch is required."
      });
    }

    const product = new Product({
      name,
      category,
      unitPrice,
      reorderLevel,
      returnQuantity,
      batches
    });

    const savedProduct = await product.save();

    // Low stock check
    await checkLowStockAndNotify(savedProduct);

    res.status(201).json({ success: true, product: savedProduct });

  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create product", error });
  }
};

// Get all products
export const getProduct = async (req, res) => {
  try {
    const products = await Product.find();
    res.status(200).json({ success: true, products });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to fetch products", error });
  }
};

// Get a product by ID
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.status(200).json({ success: true, product });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to fetch product", error });
  }
};

// Update a product
export const updateProduct = async (req, res) => {
  try {
    const { name, category, unitPrice, reorderLevel, returnQuantity, batches } = req.body;

    if (!batches || batches.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one batch is required."
      });
    }

    let updatedBatches = batches.map((b) => ({
      ...b,
      expiryDate: category === "Perishable" ? b.expiryDate : null,
    }));

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      {
        name,
        category,
        unitPrice,
        reorderLevel,
        returnQuantity,
        batches: updatedBatches
      },
      { new: true, runValidators: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    await checkLowStockAndNotify(updatedProduct);

    res.status(200).json({ success: true, product: updatedProduct });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update product",
      error: error.message
    });
  }
};

// Delete a product
export const deleteProduct = async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);

    if (!deletedProduct) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    res.status(200).json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to delete product", error });
  }
};
