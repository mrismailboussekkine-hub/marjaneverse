# MarjaneVerse

An immersive 3D supermarket shopping experience inspired by Morocco.

**[marjaneverse.ismaiiso.live](https://marjaneverse.ismaiiso.live)**

![The entrance hall, with a Friday couscous shopping list](docs/store.jpg)

You take a trolley, walk the aisles in first person, pick products off the shelves and pay at the till, in dirhams, in French, Arabic or English. Behind four zellige arches the store opens onto the places its food comes from.

> MarjaneVerse is an independent, unofficial project. It is not affiliated with or endorsed by Marjane Group. Product brands, packaging and prices are invented, and payments are simulated: nothing is charged and no bank details are requested.

## What you can do

- **Shop**: 105 products in 16 departments, sold by the piece or by weight, with shelf labels, promotions, a trolley that visibly fills up, search, a floor plan and a path of stars that leads to any product.
- **Follow a list**: six shopping lists with a budget, from Friday couscous to Mama's harira. Three stars each.
- **Step through the doors**: an olive grove in Meknès, a palm grove in Tafilalet, an argan forest in the Souss (mind the goats) and a spring in the Middle Atlas. Harvest six things and that region's products are 10 % off at the till.
- **Pay**: a cashier scans everything, then you count out notes and coins or use a demo card. The ticket can be saved as a picture.
- **Look around**: pour mint tea from as high as you dare, pet the store cat, listen to the announcements. The sky follows the time in Casablanca.
- **Skip the 3D**: the same shop, cart, lists and checkout exist as a light 2D catalogue. It opens by itself when a device has no usable WebGL.

| | |
| --- | --- |
| ![A pack of tea in hand](docs/product.jpg) | ![The argan forest](docs/terroir.jpg) |

### Controls

| | Desktop | Touch |
| --- | --- | --- |
| Walk | `W A S D` / `Z Q S D` or arrows, `Shift` to hurry | left thumb |
| Look | mouse | drag |
| Take, open, pet | click or `E` | tap |
| Trolley, list, map, search | `C` `L` `M` `F` | buttons |
| Return from a landscape | `R` | button |

## Performance

The target is an ordinary old laptop. These figures were measured on one: Intel HD Graphics 620, Core i5-7300U, Chrome, 1920 × 1080 real pixels, automatic quality, along a fixed route.

| | Average | 95th percentile frame | GPU time per frame |
| --- | --- | --- | --- |
| Whole store | 60 fps | 16.8 ms | 6 to 10 ms |
| Landscapes | 60 fps | 16.8 ms | 5 to 6 ms |

Firefox on the same machine averages 59 fps at 1.7 million pixels or less, as the resolution adapts. Edge runs the same engine as Chrome.

With the low setting and the processor artificially slowed four times, the same route averages 58 fps.

How it stays there:

- Lighting is baked into vertex colours and one small floor map. There are no light loops, shadow maps or post-processing passes.
- About 16,700 products are instanced per shelf, with two levels of detail, and shelves seen from behind are skipped. A typical view takes 14 to 55 draw calls.
- All packaging shares one texture atlas, all signs another. The floor reflections are computed in the shader instead of rendered twice.
- Resolution follows real screen pixels within a budget per quality level, then adapts to the measured frame rate. If fewer pixels do not help, sharpness is restored and detail is reduced instead.
- No image, model or sound files are downloaded. Labels, tiles, signs, geometry and audio are generated in the browser. The 3D engine is about 180 KB compressed and loads only when it is needed; landscapes load when you enter them and are freed when you leave.
- The world runs at half rate behind an open panel and stops in a hidden tab.

Settings offer automatic, low, medium and high graphics, a frame counter and reduced motion, which also follows the system preference.

## Development

Requires Node.js 22.18 or newer.

```bash
git clone https://github.com/mrismailboussekkine-hub/marjaneverse.git
cd marjaneverse
npm install
npm run dev
```

| Command | |
| --- | --- |
| `npm run dev` | development server |
| `npm test` | unit tests: prices, change, cart, path finding, quality control, product data |
| `npm run build` | type check and production build into `dist/` |
| `npm run preview` | serve the build on port 4173 |
| `npm run smoke` | plays the shop in a real browser: desktop, landscapes, catalogue, phone |
| `npm run bench` | frame pacing, CPU and GPU time along a fixed route |

`smoke` and `bench` need `npm run preview` running and an installed Chrome, or Edge with `-- --channel msedge`, or Firefox with `-- --channel firefox` after `npx playwright-core install firefox`. Set `BASE_URL` to test a deployed site.

### Structure

```
src/core     prices, cart, navigation, quality governor (pure, tested)
src/data     products, departments, shopping lists, regions
src/art      packaging, motifs and product pictures drawn on canvas
src/world    store, car park, people, landscapes, materials
src/engine   frame loop, input, sound, GPU detection
src/ui       interface and 2D catalogue (Preact)
```

Built with [Three.js](https://threejs.org), [Preact](https://preactjs.com) with signals, TypeScript and [Vite](https://vite.dev). Set in Alexandria and Aref Ruqaa, both under the SIL Open Font License.

## Deployment

The site is static and needs no environment variables. [`vercel.json`](vercel.json) sets the build command, the output folder, long-lived caching for hashed files and basic security headers.

1. Import the repository in Vercel. The Vite preset is detected.
2. Every push to `main` deploys to production; other branches get preview URLs.
3. For a custom domain, add it under **Settings → Domains** and create the DNS record Vercel shows.

Any static host works too: run `npm run build` and serve `dist/`.
