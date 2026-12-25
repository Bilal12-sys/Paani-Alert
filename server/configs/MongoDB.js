import chalk from "chalk";
import mongoose from "mongoose";

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log(chalk.greenBright("MongoDB connected successfully"));
    } catch (error) {
        console.error(chalk.redBright(`MongoDB Connection Error: ${error.message}`));
        process.exit(1);
    }
};

export default connectDB;