import dotenv from "dotenv"
dotenv.config()

import User from "./models/User.js"
import bcrypt from "bcryptjs"
import connectDB from './db/db.js'

const userRegister = async () => {
    connectDB()
    try {

        const hashPassword = await bcrypt.hash("admin2", 10);

        const newUser = new User({
            name: "Mathuwanthi Navakumar",
            email: "admin2@gmail.com",
            password: hashPassword,
            role: "admin",
        })

        await newUser.save()
        console.log("Admin user created successfully.")
    } catch (error) {
        console.error("Error registering user:", error)
    }
}

userRegister()