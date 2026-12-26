# The Boy Who Spoke to the Shadows

[Play on GitHub Pages](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/) · [Watch the trailer](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/film.html) · [Download the game](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/latest/download/Backwater.html) · [Give feedback](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/issues/new)

At sunset you find a warning in your own handwriting. Set traps around Backwater Farm. Stay alive until dawn, or find a way to stop what comes after dark. If it sees you hide, it remembers.

In **Survive the night**, Easy gives you 3 minutes to prepare and 5 minutes of night. Normal gives you 2 and 15; Hard gives you 1 and 30. Dawn wins on every difficulty, even without a weapon. Two close hits end the hunt early. **On Hard you need ammunition from the stables and the finishing shot must hit the face.** A body shot can still buy you time. In **Explore at sunset** you choose when night falls. **Endless night** has no dawn.

Play with headphones. Graphic horror, sudden loud sounds and flashes. The desktop game needs WebGL 2, a mouse and a keyboard. Choose a mode to load the farm. Press **E** to interact, **M** for your map and inventory, or **Esc** for controls and settings. Press **?** or **F1** to pause and see what the symbols on your screen mean. Press **T** to listen to a tape you've found. In a WebXR browser, open the HTTPS game link and choose **Play in VR** with two tracked controllers. For offline desktop play, download [`Backwater.html`](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/latest/download/Backwater.html) (215 MB, or 160 MB as a [ZIP](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/latest/download/Backwater.zip)) and open it in Chrome or Edge. The whole game is in that one file. It doesn't need a connection.

**M** or **Tab** opens the whole farm, from the jetty to the deep woods. Click or scroll over a spot to zoom, or use **+** to zoom in on yourself. Drag or use the arrow keys to pan. **−** zooms out; **0** returns to the whole farm. **R** shows or hides the red path to the stable workbench. The number beside it is the distance as the crow flies. In VR, move the left stick sideways to zoom and the right stick to pan.

Build nine kinds of trap at the workbench by the stable stairs. Arrange two supplies side by side or one below the other; twine and tins can make a tripwire or a bell. Lay the kitchen knife beside twine to cut a snare. You keep the knife. Pack a trap, choose it with **1–9** or from your inventory, then aim and press **E** to set it.

Sprint with **Shift**, break its line of sight and crouch with **C** to change course quietly. Step around twigs, gravel, dry grass, tins, glass, chains and lifted floorboards. Crouching softens a misstep but doesn't silence it. Ripples show how loud you are, not whether it heard you. An open eye means you are in view. Three lashes mean it has spotted you. Hard removes the early warning at the edge of its sight. You can turn off both cues in Settings. If the hunter loses you, it searches the last place it saw or heard you. Over time it patrols more often in your general area. A flashlight beam that strikes it draws it towards the light. Switch it off or swing it away and change course. Focusing on its eyes up close buys you time.

Pick up the flashlight and a spare D cell beside the letter on the farmhouse kitchen table. The old cell is almost flat. Press **F** to switch the light on or off. Holding the left mouse button to focus the beam drains the battery twice as fast. When the beam starts to flicker, press **B** to fit a spare. The light goes out while you unscrew the cap. You'll find more cells in the buildings and along the forest trails. In Endless Night you start with the flashlight.

There are 22 places to hide. Crouch before entering or leaving to make less noise. A sound gives it a place to search; seeing you slip inside tells it exactly where to reach. The flashlight goes dark when you hide. In a dry hiding place, **F** switches it back on or off. In the reeds, **F** dives or surfaces instead. Hold **Space** to quiet your breathing. If it pries the door open, wait for the pull and press **E** to shove it back.

**G** draws or slings a gun, **H** swaps guns and **R** reloads. Two close hits end the hunt. There are only four shells on the farm, but you can reach dawn without firing a shot. Personal bests keep your longest night and fastest kill in this browser for each mode and difficulty. The clock starts at nightfall and stops while paused.

If your browser blocks the title music, choose **Enable sound**. Settings has separate music and master volume controls.

## Local build

Use Node 24. For a published version, get its farm pack from the [release](https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases) matching `package.json`. The archive contains `public/`, including material and font credits. If you already have the matching `public/` directory, start at `npm ci`. Run these commands from the repository root:

```sh
tag="v$(node -p 'require("./package.json").version')"
curl -fL "https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/download/$tag/farm-$tag.zip" -o farm.zip
shasum -a 256 -c farm.sha256 && unzip farm.zip
npm ci --ignore-scripts
npm test
npm run dev
```

`npm run build` creates the web game in `dist/`. `npm run portable` packs the game and its notices into one HTML file. The game uses [Three.js](https://threejs.org/). See the [material](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/licenses/Materials.txt), [sound](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/licenses/Sounds.txt) and [font](https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/type/OFL.txt) credits. All rights reserved for the original game and its media.
