import { readFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

interface CategoryEntry {
	id: string;
	label: string;
}

interface IconEntry {
	n: string;
	c: number;
}

interface CatalogData {
	categories: readonly CategoryEntry[];
	icons: readonly IconEntry[];
}

const DEFAULT_ORIGIN = "https://silk.bzbb.dev";

function escapeHtml(value: string): string {
	return value.replace(/[&<>"]/g, (ch) => {
		if (ch === "&") return "&amp;";
		if (ch === "<") return "&lt;";
		if (ch === ">") return "&gt;";
		return "&quot;";
	});
}

function resolveOrigin(html: string): string {
	const match = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
	const href = match?.[1]?.trim();
	if (!href) return DEFAULT_ORIGIN;

	try {
		return new URL(href).origin;
	} catch {
		return DEFAULT_ORIGIN;
	}
}

function loadCatalog(root: string): CatalogData {
	const file = path.join(root, "src/lib/data/catalog.json");
	return JSON.parse(readFileSync(file, "utf8")) as CatalogData;
}

function buildJsonLd(origin: string, catalog: CatalogData, grouped: Map<number, string[]>): string {
	const categoryList = catalog.categories.map((category, index) => {
		const names = grouped.get(index) ?? [];
		const sample = names.slice(0, 8).join(", ");
		return {
			"@type": "ListItem",
			position: index + 1,
			name: `${category.label} (${names.length} icons)`,
			url: `${origin}/?cat=${encodeURIComponent(category.id)}`,
			description: `Silk ${category.label.toLowerCase()} 16x16 icons including ${sample}.`,
		};
	});

	const graph = {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebApplication",
				"@id": `${origin}/#app`,
				name: "Silk Icons Browser",
				alternateName: ["FamFamFam Silk Icons Browser", "Silk 16x16 Icon Search"],
				url: `${origin}/`,
				description:
					"Fast, keyboard-driven browser and search tool for all 1,010 FamFamFam Silk 16x16 pixel icons. Search by name or synonym, inspect at 16px to 48px, and copy icon names, CSS classes, sprite rules, or PNGs.",
				applicationCategory: "DeveloperApplication",
				operatingSystem: "Any",
				browserRequirements: "Requires JavaScript",
				isAccessibleForFree: true,
				inLanguage: "en",
				screenshot: `${origin}/og.png`,
				license: "https://creativecommons.org/licenses/by/2.5/",
				author: {
					"@type": "Person",
					name: "Be1zebub",
					url: "https://bzbb.dev/",
				},
				featureList: [
					"Client-side typo-tolerant search across 1,010 icons and synonyms",
					"16 semantic icon categories with live facet counts",
					"Pixel-grid preview scaling at 16px, 24px, 32px, and 48px",
					"Single-keystroke copy as icon name, CSS class, CSS background-position rule, or PNG",
					"Related icon strip and global popularity ranking",
				],
			},
			{
				"@type": "CollectionPage",
				"@id": `${origin}/#catalog`,
				name: "FamFamFam Silk Icon Set Catalog",
				url: `${origin}/`,
				isPartOf: { "@id": `${origin}/#app` },
				about: {
					"@type": "CreativeWork",
					name: "FamFamFam Silk Icons",
					creator: {
						"@type": "Person",
						name: "Mark James",
						url: "https://www.famfamfam.com/lab/icons/silk/",
					},
					license: "https://creativecommons.org/licenses/by/2.5/",
				},
				mainEntity: {
					"@type": "ItemList",
					name: "Silk Icon Categories",
					numberOfItems: categoryList.length,
					itemListElement: categoryList,
				},
			},
			{
				"@type": "FAQPage",
				"@id": `${origin}/#faq`,
				mainEntity: [
					{
						"@type": "Question",
						name: "What is the FamFamFam Silk icon set?",
						acceptedAnswer: {
							"@type": "Answer",
							text: "FamFamFam Silk is a classic collection of 1,010 crisp 16x16 PNG icons created by Mark James for web apps, toolbars, and developer tools.",
						},
					},
					{
						"@type": "Question",
						name: "How can I copy an icon from Silk Icons Browser?",
						acceptedAnswer: {
							"@type": "Answer",
							text: "Press Enter or click an icon to copy its name, or use the action bar to copy the .silk CSS class, full CSS sprite rule, or 16x16 PNG image to your clipboard.",
						},
					},
					{
						"@type": "Question",
						name: "What license do FamFamFam Silk icons use?",
						acceptedAnswer: {
							"@type": "Answer",
							text: "The Silk icon artwork by Mark James is licensed under Creative Commons Attribution 2.5 (CC BY 2.5), free for personal and commercial use with attribution.",
						},
					},
				],
			},
		],
	};

	const serialized = JSON.stringify(graph).replace(/</g, "\\u003c");
	return `<script type="application/ld+json">${serialized}</script>`;
}

function buildAppFallbackHtml(origin: string, catalog: CatalogData, grouped: Map<number, string[]>): string {
	const categorySections = catalog.categories
		.map((category, index) => {
			const names = grouped.get(index) ?? [];
			const href = `${origin}/?cat=${encodeURIComponent(category.id)}`;
			const chips = names.map((name) => `<code>${escapeHtml(name)}</code>`).join(" ");
			return [
				`\t\t\t\t<section aria-labelledby="cat-${escapeHtml(category.id)}">`,
				`\t\t\t\t\t<h2 id="cat-${escapeHtml(category.id)}"><a href="${escapeHtml(href)}">${escapeHtml(category.label)}</a> (${names.length})</h2>`,
				`\t\t\t\t\t<p>${chips}</p>`,
				`\t\t\t\t</section>`,
			].join("\n");
		})
		.join("\n");

	return [
		`<div id="app">`,
		`\t\t\t<main style="max-width:68rem;margin:0 auto;padding:2rem;font-family:system-ui,sans-serif;line-height:1.5">`,
		`\t\t\t\t<h1>Silk Icons Browser</h1>`,
		`\t\t\t\t<p>Fast, keyboard-driven catalog of all ${catalog.icons.length.toLocaleString("en-US")} <a href="https://www.famfamfam.com/lab/icons/silk/">FamFamFam Silk</a> 16x16 PNG icons (CC BY 2.5 by Mark James). Search by name or synonym, inspect at 16px, 24px, 32px, or 48px, and copy icon names, CSS classes, sprite rules, or PNGs.</p>`,
		`\t\t\t\t<p>Shortcuts: <code>/</code> or <code>Ctrl+K</code> to search, arrow keys to browse, <code>Enter</code> or <code>c</code> to copy.</p>`,
		categorySections,
		`\t\t\t</main>`,
		`\t\t</div>`,
	].join("\n");
}

function buildNoscriptHtml(origin: string, catalog: CatalogData, grouped: Map<number, string[]>): string {
	const links = catalog.categories
		.map((category, index) => {
			const count = grouped.get(index)?.length ?? 0;
			const href = `${origin}/?cat=${encodeURIComponent(category.id)}`;
			return `<a href="${escapeHtml(href)}">${escapeHtml(category.label)} (${count})</a>`;
		})
		.join(" · ");

	return [
		`<noscript>`,
		`\t\t\t<p style="padding:1rem 2rem;font-family:system-ui,sans-serif">`,
		`\t\t\t\tInteractive search and clipboard copy require JavaScript. Categories: ${links}.`,
		`\t\t\t\tArtwork by <a href="https://www.famfamfam.com/lab/icons/silk/">FamFamFam</a> (CC BY 2.5).`,
		`\t\t\t</p>`,
		`\t\t</noscript>`,
	].join("\n");
}

/**
 * Injects Schema.org JSON-LD and semantic catalog HTML derived from
 * `src/lib/data/catalog.json` so crawlers see structured metadata and all
 * 1,010 icon names on initial fetch.
 */
export function silkSeo(root: string): Plugin {
	return {
		name: "silk-seo",
		transformIndexHtml: {
			order: "post",
			handler(html) {
				const origin = resolveOrigin(html);
				const catalog = loadCatalog(root);
				const grouped = new Map<number, string[]>();

				for (const icon of catalog.icons) {
					const list = grouped.get(icon.c);
					if (list) list.push(icon.n);
					else grouped.set(icon.c, [icon.n]);
				}

				const jsonLd = buildJsonLd(origin, catalog, grouped);
				const appFallback = buildAppFallbackHtml(origin, catalog, grouped);
				const noscript = buildNoscriptHtml(origin, catalog, grouped);

				return html
					.replace("<!-- @json-ld -->", () => jsonLd)
					.replace('<div id="app"></div>', () => appFallback)
					.replace(/<noscript>[\s\S]*?<\/noscript>/i, () => noscript);
			},
		},
	};
}
