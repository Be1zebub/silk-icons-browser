import { mount } from "svelte"
import "./app.css"
import Root from "./Root.svelte"

const target = document.getElementById("app")

if (!target) {
	throw new Error("Missing #app mount node")
}

// Replace build-time SEO fallback content before mounting the interactive app.
target.replaceChildren()

export default mount(Root, { target })
