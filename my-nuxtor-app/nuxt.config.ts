import process from "node:process";

const host = process.env.TAURI_DEV_HOST;

export default defineNuxtConfig({
	runtimeConfig: {
		yandexMail: {
			lookbackDays: process.env.NUXT_YANDEX_MAIL_LOOKBACK_DAYS || "365",
			maxMessages: process.env.NUXT_YANDEX_MAIL_MAX_MESSAGES || "2000",
			maxSuggestions: process.env.NUXT_YANDEX_MAIL_MAX_SUGGESTIONS || "100"
		},
		langflow: {
			baseUrl: process.env.NUXT_LANGFLOW_BASE_URL || "",
			flowId: process.env.NUXT_LANGFLOW_FLOW_ID || "",
			apiKey: process.env.NUXT_LANGFLOW_API_KEY || "",
			authorization: process.env.NUXT_LANGFLOW_AUTHORIZATION || ""
		},
		oauth: {
			yandex: {
				clientId: process.env.NUXT_OAUTH_YANDEX_CLIENT_ID,
				clientSecret: process.env.NUXT_OAUTH_YANDEX_CLIENT_SECRET,
				redirectURL: process.env.NUXT_OAUTH_YANDEX_REDIRECT_URL
			}
		},
		public: {
			strapiUrl: process.env.NUXT_PUBLIC_STRAPI_URL || "http://localhost:1337/api",
			langflow: {
				hostUrl: process.env.NUXT_PUBLIC_LANGFLOW_HOST_URL || process.env.NUXT_LANGFLOW_BASE_URL || "",
				flowId: process.env.NUXT_PUBLIC_LANGFLOW_FLOW_ID || process.env.NUXT_LANGFLOW_FLOW_ID || "",
				windowTitle: process.env.NUXT_PUBLIC_LANGFLOW_WINDOW_TITLE || "NeyeroBoris",
				apiKey: process.env.NUXT_PUBLIC_LANGFLOW_API_KEY || ""
			}
		}
	},
	modules: [
		"nuxt-auth-utils",
		"@vueuse/nuxt",
		"@nuxt/ui",
		"nuxt-svgo",
		"reka-ui/nuxt",
		"@nuxt/eslint"
	],
	app: {
		head: {
			title: "Nuxtor",
			charset: "utf-8",
			viewport: "width=device-width, initial-scale=1",
			meta: [
				{ name: "format-detection", content: "no" },
				{ name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1" }
			],
			script: [
				{
					src: "https://cdn.jsdelivr.net/gh/langflow-ai/langflow-embedded-chat@main/dist/build/static/js/bundle.min.js",
					defer: true
				}
			]
		}
		// pageTransition: {
		// 	name: "page",
		// 	mode: "out-in"
		// },
		// layoutTransition: {
		// 	name: "layout",
		// 	mode: "out-in"
		// }
	},
	css: [
		"@/assets/css/main.css"
	],
	svgo: {
		autoImportPath: "@/assets/"
	},
	ssr: false,
	dir: {
		modules: "app/modules"
	},
	ui:{
		fonts: false
	},
	// imports: {
	// 	presets: [
	// 		{
	// 			from: "zod",
	// 			imports: [
	// 				"z",
	// 				{
	// 					name: "infer",
	// 					as: "zInfer",
	// 					type: true
	// 				}
	// 			]
	// 		}
	// 	]
	// },
	components: {
		dirs: [
			{
				path: "~/components",
				pathPrefix: false
			}
		]
	},
	vue: {
		compilerOptions: {
			isCustomElement: (tag: string) => tag.startsWith("langflow-")
		}
	},
	vite: {
		clearScreen: false,
		envPrefix: ["VITE_", "TAURI_"],
		server: {
			strictPort: true,
			hmr: host
				? {
					protocol: "ws",
					host,
					port: 3001
				}
				: undefined,
			watch: {
				ignored: ["**/src-tauri/**"]
			}
		}
	},
	devServer: {
		host: host || "0.0.0.0"
	},
	router: {
		options: {
			scrollBehaviorType: "smooth"
		}
	},
	eslint: {
		config: {
			standalone: false
		}
	},
	devtools: {
		enabled: true
	},
	experimental: {
		typedPages: true
	},
	compatibilityDate: "2026-01-01"
});
