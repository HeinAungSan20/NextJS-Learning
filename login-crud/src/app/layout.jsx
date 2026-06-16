import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/common/Navbar";
import "./globals.css";

export const metadata = {
  title: "User Management System",
  description: "A complete user authentication and management system",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main className="min-h-screen bg-gray-50">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
