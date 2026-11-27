import { createBrowserRouter, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Reader from "./pages/Reader";
import Tajweed from "./pages/Tajweed";
import Practice from "./pages/Practice";
import Prayer from "./pages/Prayer";
import Progress from "./pages/Progress";
import Sources from "./pages/Sources";

export const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <Layout />,
      children: [
        { index: true, element: <Home /> },
        { path: "quran", element: <Reader /> },
        { path: "tajweed", element: <Tajweed /> },
        { path: "practice", element: <Practice /> },
        { path: "prayer", element: <Prayer /> },
        { path: "progress", element: <Progress /> },
        { path: "sources", element: <Sources /> },
        { path: "admin", element: <Navigate to="/progress" replace /> },
        { path: "*", element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" },
);
