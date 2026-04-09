import jwt from 'jsonwebtoken';
import User from '../models/User.js'
import bcrypt from 'bcryptjs'

const login = async (req, res) => {
    try {
        const {email, password} = req.body;
        const user = await User.findOne({email})
        if(!user){
            return res.status(404).json({success: false, error: "User Not Found"})
        }

        const isMatch = await bcrypt.compare(password, user.password)
        if(!isMatch){
            return res.status(404).json({success: false, error: "Password Does not Match!"})
        }

        const token = jwt.sign({_id: user._id, role: user.role},
            process.env.JWT_KEY, {expiresIn: "10d"}
        )

        return res.status(200).json({success: true, token, user: {_id: user._id, name: user.name, role: user.role },
        })
    } catch (error) {
        return res.status(500).json({success: false, error: error.message})
    }
}

const verify = (req, res) => {
    return res.status(200).json({success: true, user: req.user})
}

const changePassword = async (req, res) => {
    try {
      const id = req.user._id
      const { oldPassword, newPassword } = req.body
  
      if (!oldPassword || !newPassword) {
        return res.status(400).json({ success: false, error: "Both old and new passwords are required" })
      }
  
      const user = await User.findById(id)
      if (!user) {
        return res.status(404).json({ success: false, error: "User not found" })
      }
  
      const isMatch = await bcrypt.compare(oldPassword, user.password)
      if (!isMatch) {
        return res.status(400).json({ success: false, error: "Old password is incorrect" })
      }
  
      const hashedNewPassword = await bcrypt.hash(newPassword, 10)
      user.password = hashedNewPassword
      await user.save()
  
      return res.status(200).json({ success: true, message: "Password updated successfully" })
    } catch (err) {
      console.error(err)
      return res.status(500).json({ success: false, error: "Server error while changing password" })
    }
  }

export { login, verify, changePassword }