import { Link, useLocation } from "react-router-dom";
import { QrCode, History, ScanQrCode } from "lucide-react";

export function Layout({ children }) {
  const location = useLocation();

  const MENU_ITEMS = [
    { icon: QrCode, label: "QR Verify", to: "/" },
    { icon: ScanQrCode, label: "QR Scan", to: "/scan" },
    { icon: History, label: "History Scan", to: "/history" },
  ];

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-50 text-slate-800 overflow-x-hidden">
      <nav className="fixed z-50 bg-white border-slate-200 shadow-md bottom-0 left-0 w-full h-16 flex flex-row justify-around items-center lg:top-0 lg:h-screen lg:w-56 lg:flex-col lg:justify-start lg:items-stretch lg:py-6 border-t lg:border-t-0 lg:border-r">
        <div className="hidden lg:block px-6 mb-6">
          <img
            src="./logo.png"
            alt="logo"
            className="w-64 h-16 object-contain"
          />
        </div>
        {MENU_ITEMS.map(({ icon: Icon, label, to }) => {
          const isActive = location.pathname === to;

          return (
            <Link
              key={label}
              to={to}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-5 text-xs lg:flex-row lg:justify-start lg:gap-3 lg:px-6 lg:py-3 lg:text-sm font-medium transition-colors ${
                isActive
                  ? "text-cyan-600 bg-cyan-50 lg:border-r-4 lg:border-cyan-500 py-2 px-5 rounded-lg"
                  : "text-slate-600 hover:text-cyan-600 hover:bg-slate-100"
              }`}
            >
              <Icon size={20} />
              <span className="xs:block lg:block">{label}</span>
            </Link>
          );
        })}
      </nav>

      <main className="flex-1 pb-20 lg:pb-0 lg:pl-56 bg-white min-h-screen">
        {children}
      </main>
    </div>
  );
}
