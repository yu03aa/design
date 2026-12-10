import { createRoot } from "react-dom/client";
import { AppShell } from "./components/AppShell";
import "../design/tokens/tokens.css";
import "./styles/app.css";
import "@fontsource/noto-sans-jp/900.css";
import "@fontsource/noto-sans-jp/700.css";
createRoot(document.getElementById("root")!).render(<AppShell />);
if (import.meta.env.DEV) void import("./dev/debug");

import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/inter/900.css";
import "@fontsource/noto-sans-jp/800.css";
