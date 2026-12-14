import express from "express";
import cors from "cors";
import helmet from "helmet";
import healthRoutes from "./routes/health.routes";
import authRoutes from "./routes/auth.routes";
import donorRoutes from "./routes/donor.routes";
import adminRoutes from "./routes/admin.routes";
import requestRoutes from "./routes/request.routes";
import donationRoutes from "./routes/donation.routes";
import notificationRoutes from "./routes/notification.routes";
import testRoutes from "./routes/test.routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/donor", donorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/test", testRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
