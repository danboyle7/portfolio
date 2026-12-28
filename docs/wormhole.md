# A winding flight through time

## Camera and depth

A [perspective camera](https://threejs.org/manual/pages/cameras.html) lets nearby objects grow across the frame as the camera passes them. The camera aims a short distance ahead along the same path that defines the tunnel. The next bend comes into view before the camera banks into it. Reversing the trip changes which way the lens faces. The watch hands, gears and suspended debris follow the same timeline in reverse.

Two translucent surfaces and one opaque surface at different radii give the clouds parallax. A nearby rock has a longer streak than a distant grain because the renderer projects both through the camera at two instants, ten milliseconds apart. The camera slows as the watch approaches so the dial stays readable.

## Crossing the glass

The opening scan line starts at the center of the live display. The image collapses into it as the camera enters the green end of the wormhole. The same three walls carry the circuit traces and the nebula for the entire flight. Distance along the tunnel determines how much of each material appears. The distant bend turns blue while the traces closest to the lens are still green. The same eddies that shape the gas bend the traces into filaments as the camera catches up.

At the exit, the renderer projects a point on the approaching bend onto a pane of glass. A pulse of light there sends cracks along the edges of irregular polygons. The smallest splinters near the impact separate first. Each piece turns and refracts the moving tunnel as it flies past the lens. Amber light spills through the gaps on the way to the present, green on the way back to the CRT.

## Light and material

[Hubble’s view of the Veil Nebula](https://esahubble.org/images/heic1520a/) and [Webb’s image of Cassiopeia A](https://science.nasa.gov/asset/webb/cassiopeia-a-nircam-image/) informed the shape of the filaments and knots of light. The original 2048 × 2048 texture combines layers of periodic noise, distorted contours and fine grain. The images serve only as references.

The [Three.js lava example](https://threejs.org/examples/webgl_shader_lava.html) combines moving texture coordinates and bloom. Here the filaments flow at several speeds. A separate low-resolution blur spreads the highlights into the surrounding gas.

## Rendering budget

Following [WebGL performance guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), the renderer batches the dust and rock fragments, limits the drawing buffer and reduces resolution after sustained slow frames. During the countdown, both the destination desk and the flight render at thumbnail size to prepare their meshes and shaders. The desk expands behind the tunnel once it fills the screen. Reduced motion bypasses the flight entirely.
