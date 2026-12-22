# The Boy Who Spoke to the Shadows

[Play on GitHub Pages](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/) · [Watch the trailer](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/film.html) · [Offline game](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/latest/download/Backwater.zip) · [Give feedback](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/issues/new)

At sunset you find a warning in your own handwriting. Set traps around Backwater Farm. Stay alive until dawn, or find a way to stop what comes after dark. If it sees you hide, it remembers.

Play with headphones. Graphic horror, sudden loud sounds and flashes. The desktop game needs WebGL 2, a mouse and a keyboard. Press **E** to interact, **M** for your map and inventory, or **Esc** for controls and settings. In a WebXR browser, open the HTTPS game link and choose **Play in VR** with two tracked controllers. For offline desktop play, unzip the download and open `Backwater.html`.

Seven kinds of trap, 22 places to hide and two locked guns. If it pries the door open, wait for the pull and press **E** to shove it back. **G** draws or slings a gun, **H** swaps guns and **R** reloads. Two close hits end the hunt. You can also make it through the night without a gun.

If your browser blocks the title music, choose **Enable sound**. Settings has separate music and master volume controls.

## Local build

Use Node 24. The [release](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases) matching `package.json` contains the farm pack. The archive includes `public/` and its material and font credits. From the repository root:

```sh
tag="v$(node -p 'require("./package.json").version')"
curl -fL "https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/download/$tag/farm-$tag.zip" -o farm.zip
shasum -a 256 -c farm.sha256 && unzip farm.zip
npm ci --ignore-scripts
npm test
npm run dev
```

`npm run build` creates the web game in `dist/`. `npm run portable` packs the game and its notices into one HTML file. The game uses [Three.js](https://threejs.org/). See the [material](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/licenses/Materials.txt) and [font](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/type/OFL.txt) credits. All rights reserved for the original game and its media.
