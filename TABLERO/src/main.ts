import "./theme/styles.css";
import { App } from "./app";
import './mobile.css';

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("No #app element found");

const app = new App(root);
app.init().catch(console.error);
