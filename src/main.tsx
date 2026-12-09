import { createRoot } from "react-dom/client";
import { AppShell } from "./components/AppShell";
import "./styles/tokens.css";
import "./styles/app.css";
import "@fontsource/noto-sans-jp/900.css";
import "@fontsource/noto-sans-jp/700.css";
createRoot(document.getElementById("root")!).render(<AppShell />);
if (import.meta.env.DEV) void import("./dev/debug");
