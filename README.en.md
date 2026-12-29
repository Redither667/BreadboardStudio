# Breadboard Studio

[Open the editor](https://redither667.github.io/BreadboardStudio/?lang=en) · [简体中文](README.md) · [繁體中文](README.zh-TW.md)

Draw solderless breadboard layouts in your browser. Start with the editable 555 LED flasher or choose **New** for a blank board or another example. For offline use, download [docs/index.html](docs/index.html) and open it in a browser.

Select [Examples](https://redither667.github.io/BreadboardStudio/?examples=amplifier&lang=en) in the top bar to preview four book experiments and five basic circuits. Press **1**, **2** or **3** for wiring, X-ray or values. **Edit in new tab** opens a fresh copy and leaves your current drawing and undo history intact. Reloading restores the original example. Use **Save** to download a JSON project before leaving if you want to keep your edits.

The editor starts in the first supported browser language. Switch between English, Simplified Chinese and Traditional Chinese using the menu in the top right. Your drawing, custom labels and undo history stay in place. A language specified in the URL takes priority.

## Circuit simulation

Select **Simulate** in the upper right to run your drawing or try a separate experiment on the same canvas. The entire circuit fits in view when you enter simulation or switch circuits. Drag to pan, use the mouse wheel or pinch on a trackpad to zoom, and press **0** to fit the circuit again. Resetting or changing modes keeps your current view. The same button changes to **Exit simulation**. Select it again to restore your editing view.

Use the left panel to adjust switches, knobs and sensors. Click a part to see its readings, the last eight seconds of data and its parameters on the right. On narrow screens, open the panels with **Controls** and **Details** at the top. Drag a trimmer horizontally to move the wiper. At 0% it contacts pin 2 and at 100% it contacts pin 3. Click switches, buttons and individual DIP levers on the board. Both illustration styles show their current state. You can pause, change speed or advance by 0.1 s. Changing modes or parameters resets charge, damage and switches.

- **Ideal** ignores leakage and damage. Run [Capacitor leakage](https://redither667.github.io/BreadboardStudio/?sim=hold&simMode=ideal&lang=en) for one second and open S1. C1 stays near 9 V.
- **Semi-ideal** adds a parallel leakage resistance. In [the same circuit](https://redither667.github.io/BreadboardStudio/?sim=hold&simMode=semi&lang=en), the 10 μF capacitor discharges through about 5.33 MΩ to 7.46 V ten seconds after opening S1. Compare the [555 flasher](https://redither667.github.io/BreadboardStudio/?sim=timer&simMode=semi&lang=en) in both modes too.
- Run [Resistor overload](https://redither667.github.io/BreadboardStudio/?sim=overload&simMode=semi&lang=en). The 150 Ω resistor dissipates 0.54 W at 9 V. With the default 0.25 W rating it heats up and fails open at 100% thermal load. Try a 1 W rating. Reducing power before failure lets the part cool.

Semi-ideal mode picks reference parts by capacitance, part number, LED color and diameter. Click a reference to open its datasheet. A dot marks a manual override. Other fields still update with the part. Existing drawings keep saved settings. Click **Restore automatic ratings** and save to clear overrides. Charge and damage stay out of the drawing.

**Reference parts**　Leakage uses linear estimates based on maximum leakage or minimum insulation resistance. Typical samples may leak much less. C is in μF, V is the rated voltage in volts and leakage limits are in μA.

- [Panasonic M-A](https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf) electrolytics use max(0.01 CV, 3) for the 6.3–100 V series and 0.06 CV + 10 for 160–450 V after two minutes at rated voltage and 20 °C. The model divides rated voltage by this limit for the parallel resistance. The default is 50 V below 10 μF and 16 V otherwise.
- [KEMET Goldmax C32X X7R](https://content.kemet.com/datasheets/KEM_C1050_GOLDMAX_X7R.pdf#page=4) ceramics use minimum insulation resistance after 120 s at rated voltage and 25 °C. Use min(1000/C, 100000) MΩ below 0.18 μF and min(100/C, 10000) MΩ otherwise. The default is 50 V through 4.7 μF and 25 V above that.
- [YAGEO CFR-25](https://www.yageogroup.com/component-documentation/download/specsheet/CFR-25JR-52-3K3#page=3) resistors and [Bourns 3296](https://www.bourns.com/docs/Product-Datasheets/3296.pdf) trimmers use their respective 0.25 W and 0.5 W ratings at 70 °C.
- [Vishay 1N4148](https://www.vishay.com/docs/81857/1n4148.pdf) reverse leakage limits at 25 °C are 25 nA at 20 V and 5 μA at 75 V. The [1N4001–1N4007](https://www.vishay.com/docs/88503/1n4001.pdf) family uses 5 μA at each rated blocking voltage and a 1 A average rectified current limit.
- LEDs use separate 3 mm and 5 mm references. For example, the red [Kingbright WP7113ID](https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf#page=2) has a typical 1.9 V drop at 10 mA, a 30 mA DC limit and a 75 mW power limit.

**Transistor pin order**　Select a transistor to see its three holes under Pin order. Auto follows a reference package. For TO-92 examples, [PN2222A](https://www.onsemi.com/download/data-sheet/pdf/pn2222a-d.pdf) uses EBC, [P2N2222A](https://www.onsemi.com/download/data-sheet/pdf/p2n2222a-d.pdf) and [BC547](https://www.onsemi.com/download/data-sheet/pdf/bc550-d.pdf) use CBE, and [2SA1015](https://www.cieri.net/Documenti/Data%20Sheets/Transistors/2SA1015%20%28Toshiba%29.pdf) uses ECB. Order follows the three lead slots through rotation. Verify the exact manufacturer and package, particularly on older drawings labeled 2N2222, which use PN2222A as a reference. All six permutations are available. A manual override keeps the holes fixed and updates the editor and simulator together. Choose Auto to follow the model again.

**Experiments**　Select a circuit in the simulator. Use **Edit on canvas** to change its wiring and Undo to return to the original drawing.

- [Two-transistor flasher](https://redither667.github.io/BreadboardStudio/?sim=transistors&simMode=semi&lang=en) alternates two LEDs. Reset precharges one coupling capacitor to 2% of the supply to start the symmetric oscillator. Inspect VBE, VCE, IB, IC, cutoff, active operation and saturation. In older copies of this flasher and the delay light without saved pin order, check the original top-to-bottom CBE wiring.
- Compare the relay [with a flyback diode](https://redither667.github.io/BreadboardStudio/?sim=flyback&simMode=semi&lang=en) and [without one](https://redither667.github.io/BreadboardStudio/?sim=unprotected&simMode=semi&lang=en). Close S1, advance 0.1 s and reopen it. DPDT and 4100 contacts respond to coil current and switching delay. Coil resistance and timing use reference sheets such as the [Omron G5V-2](https://omronfs.omron.com/en_US/ecb/products/pdf/en-g5v_2.pdf#page=2). Inductance, parasitics and transistor gain are estimates. Semi-ideal mode illustrates an open-circuit failure when a [flyback transient](https://www.ti.com/lit/an/slvae30e/slvae30e.pdf) exceeds the transistor voltage limit. It cannot predict the actual peak or time of failure.
- The [light and temperature alarm](https://redither667.github.io/BreadboardStudio/?sim=alarm&simMode=semi&lang=en) uses an LDR, NTC thermistor and LM339 to drive an active buzzer. Each closure of S1 in the [counter](https://redither667.github.io/BreadboardStudio/?sim=counter&simMode=semi&lang=en) advances a [4026B](https://www.ti.com/lit/ds/symlink/cd4026b.pdf) driving a common-cathode seven-segment display. Simplified models also cover the 4011, 4069, 4013, 4017, LM741, LM386, 7805, 7806, 78M33 and ULN2003.
- [Uno Blink](https://redither667.github.io/BreadboardStudio/?sim=uno&simMode=semi&lang=en) uses simulated USB power. Expand **Uno sketch** to edit setup and loop. The interpreter accepts pinMode, digitalWrite, analogWrite, delay and single-statement if conditions using digitalRead or analogRead. Include at least one delay of 1–60,000 ms in loop. PWM on D3, 5, 6, 9, 10 and 11 runs at 500 Hz. There is no general C++ compiler or access to a physical [board](https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf). You can explicitly save the sketch to the current drawing.

**Scope**　Use one DC supply pair, battery pack or Uno. Separate boards and split rails retain their electrical boundaries. Wires, resistors, capacitors, trimmers, switches, reed contacts, diodes, LEDs and 8-pin 555s are supported. Supply shorts and unsupported parts stop the run. The time step shrinks from a maximum of 5 ms according to the circuit and switching state.

**Audio**　Adjust the test sine wave’s frequency and amplitude as the circuit runs. The speaker is resistive in ideal mode. Semi-ideal mode adds a series voice coil inductance of 0.2 mH based on the [VISATON FRS 5 (8 Ω)](https://www.visaton.de/index.php/en/products/drivers/fullrange-systems/frs-5-8-ohm). Adjust this estimate for your speaker. The trace and RMS meter show speaker terminal voltage. Playback follows coil current. Select **Listen** to hear the 48 kHz signal at 1× speed. Pausing mutes playback. Playback volume is independent of the circuit. The model omits diaphragm, enclosure and room acoustics.

**Teaching assumptions**　Load is the largest of the power ratio, forward current ratio and squared voltage ratio. Electrolytics have an assumed 1 V reverse limit. Silicon diodes use a 0.7 V forward drop and omit reverse breakdown curves. The model assumes a 4 s time constant and open-circuit failure throughout. Settings and failure times are illustrative. Do not use them to assess hardware safety. See [KEMET on capacitor models](https://content.kemet.com/datasheets/F3101_MIL-PRF-11015.pdf#page=2), [Vishay on pulse loads](https://www.vishay.com/docs/28810/pulseloadhandling.pdf) and [TI on the NE555](https://www.ti.com/product/NE555).

## Book experiments

Open **New → Book experiments** to choose a circuit. Every direct link starts with the original circuit and leaves your main draft untouched. Press **2** for X-ray, **3** for values and **1** to return to wiring.

- [Nice Dice](https://redither667.github.io/BreadboardStudio/?example=dice&lang=en) · [Editable SVG](docs/examples/dice.svg) · [Run the circuit](https://redither667.github.io/BreadboardStudio/?sim=dice&lang=en). Charles Platt, *Make: Electronics*, third edition, experiment 23, pp. 225–226, Figs. 23-14 and 23-15. Select **Run**, then click S1 on the right to roll. Click S1 again to stop. Toggle S2 on the left to add 100 μF and slow down the 555. The two halves of the 74HC393 count through all 36 combinations. The 74HC08 resets each counter at six. The 74HC27 and 74HC32 decode the patterns on the 14 board LEDs.
- [Adjustable delay light](https://redither667.github.io/BreadboardStudio/?example=delay&lang=en) · [Editable SVG](docs/examples/delay.svg). Charles Platt, *Make: Electronics*, third edition, experiment 10, p. 96, Figs. 10-21 and 10-22. On this 9 V board, trace the 10K trimmer wiper to the 1000 μF capacitor and 2N3904 base. Hold Alt and move the transistor body to leave its leads in place.
- [Light-controlled tone](https://redither667.github.io/BreadboardStudio/?example=light-sound&lang=en) · [Editable SVG](docs/examples/light-sound.svg). Charles Platt, *Make: More Electronics*, experiment 3, p. 18, Fig. 3-2 and Appendix B, pp. 343–344. This 5 V layout uses the second-edition style. Follow the green jumper from 555 pin 2 to 6 and the PT334-6C emitter to pin 5. The short collector lead is marked C. The layout keeps the 100 Ω resistor from the schematic in series with a 50 Ω speaker. The 63 Ω speaker in the photo in Fig. 3-3 omits the resistor.
- [Two-stage audio amplifier](https://redither667.github.io/BreadboardStudio/?example=amplifier&lang=en) · [Editable SVG](docs/examples/amplifier.svg). Charles Platt, *Make: More Electronics*, experiment 12, pp. 88–89, Figs. 12-2 and 12-3. On this 9 V board, follow the microphone signal through the LM741 preamp, 10 kΩ volume control and LM386 power amp. Press **2** to trace the orange jumpers to the 100 kΩ feedback resistor and the green jumper from the wiper to LM386 pin 3. The photo shows only the speaker wires. The drawing includes the full output branch from Fig. 12-2 and uses a 50 Ω speaker, the minimum impedance listed in Appendix B, p. 345.

All drawings use editable built-in parts. Run the [delay light](https://redither667.github.io/BreadboardStudio/?sim=delay&simMode=semi&lang=en), [light-controlled tone](https://redither667.github.io/BreadboardStudio/?sim=light-sound&simMode=semi&lang=en) and [two-stage audio amplifier](https://redither667.github.io/BreadboardStudio/?sim=amplifier&simMode=semi&lang=en) directly.

## Parts from Make: More Electronics

[Open the 13 new parts](https://redither667.github.io/BreadboardStudio/?library=more&lang=en) · [Browse 54 presets](https://redither667.github.io/BreadboardStudio/?library=models&lang=en) · [Compare the two styles](docs/examples/more-components.svg)

The filter above the search field changes only the parts list. The additions follow Appendix B, pp. 343–350 of Charles Platt's *Make: More Electronics* and the component illustrations in the experiments.

- Sensors and audio include an electret mic, active buzzer, ATS177 Hall sensor and ITR9606-F optical interrupter. Select a sensor to check which holes correspond to its terminals.
- Controls include 4- and 8-position DIP switches, a DPDT button, an SPDT toggle, a reed switch, a DS1E latching relay and an ECW1J rotary encoder. Select a switch number to set its illustrated position.
- The LED light bar, 1–40 pin headers or sockets and a wired 9V battery cover display, connections and power. Parts are drawn to the breadboard grid. Pin functions can vary between models.

Search for a model such as `LM741`, `74HC164` or `4067B`, or use **Presets** in the inspector. There are 32 chip models, 19 transistors and three regulators. The 24-pin presets start with the wide body. Pin count and row spacing remain editable. Existing projects retain their saved footprints.

## 130 Projects and split rails

[Open the parts list](https://redither667.github.io/BreadboardStudio/?library=130&lang=en) for Wang Xiaopeng’s 《面包板电子制作130例》, tables 1-1-1 and 1-6-1. Search for capacitor markings 102–104, the MG45, 9012 / 9013 or 4011 / 4013 / 4017 / 4069. The kit includes 3 mm LEDs, a six-pin 4100 relay, a holder for up to four AA cells, a probe and a touch pad. The two COM pins share one contact. Check the pin assignments against your package.

Both editions show stripes by default on dual rails and hide them on single rails, including the SYB-120 and SYB-130. Select a board and use **Rail stripes** to show, hide or restore the default. Select the center of a dual-rail board to change both sides together, or select one power strip to change that side alone. Each strip keeps its setting when detached, joined or copied. The X and Y labels and rail breaks remain visible.

Choose **Add board → Power rail continuity**, or select a board and toggle breaks after groups of five holes. The [SYB-130](https://szhenghongtong.en.made-in-china.com/product/MQkRanzUuYhX/China-Syb-130-760-Point-Solderless-Breadboard.html) starts with 20 + 15 + 20 holes per rail, as in Fig. 1-2-4. The [SYB-120](https://electropeak.com/bread-board-8-5-46-175mm) and [MB-102 style board](https://www.handsontec.com/dataspecs/m102-830-bread-board.pdf) start continuous. Splitting either starts at 25 + 25, an editable preset. The 830-hole board retains the BB830 dimensions. Select a detached or mounted rail pair to change one side only. Old continuous rails remain continuous.

The [9V battery](https://data.energizer.com/pdfs/522.pdf) measures 26.5 × 48.5 mm including the terminals. The [four-cell holder](https://www.adafruit.com/product/3859) measures 62.3 × 57 mm with [AA cells](https://data.energizer.com/pdfs/E91NA0426.pdf) 14.5 mm in diameter and 50.5 mm long. Both use the board’s 2.54 mm pitch as a scale. New batteries sit outside the board. Drag the case to adjust its position.

## Drawing a circuit

1. Choose a drawing style and single or dual power rails independently. Disconnect the inner rails before switching to a single rail on each side.
2. Drag parts from the library or select a part and click a hole. Drag endpoints to reconnect. Hold **Alt / Option** and drag to move the body while keeping the pins in place. Use **Body only** and the arrow keys for small adjustments.
   - Select a transistor and drag a white dot to reconnect E, B or C. Hover over a dot to see its pin and hole in the status bar. With E and C two pitches apart in one row or column, the editor recognizes B at **−2, −1, 0 or +1** pitches along the perpendicular bisector. Choosing a preset moves only B. Other arrangements use a free layout. **Reset body** positions the case using the current holes and leaves all three connections intact.
3. Press **W** and click two holes to connect them. Shift-click along the way to insert bends. On a selected wire, drag a white dot to add a bend. Drag a solid dot to move it or double-click to remove it.
   Bends snap to nearby hole centers and move freely between holes. Hold **⌥ / Alt** to bypass snapping, or turn off **Snap bends to holes** in the inspector while drawing or selecting a wire. Only the two ends make electrical connections.
4. Press **R** to rotate, **T** to label, **1 / 2 / 3** to change views, **0** to fit and **Esc** to leave a tool. Hold Space to pan. X-ray highlights occupied strips and individual rail segments. Click **Simulate** to run supported circuits.
5. Click **Save** for a JSON project, **Export** for an editable SVG or a PNG, and **Parts list** for CSV. Drafts are local to your browser. Save a file before switching devices.

Drag between holes to place both pins of a two-terminal part, or click for default spacing. You can also start a wire, pick a two-pin part and click the second hole. The wire tool stays active between wires. Use the selection tool to finish.

Shift-click to add or remove parts. Copy with **⌘ / Ctrl + C**, point at the destination and paste with **⌘ / Ctrl + V**. The group keeps its layout and bends and receives new reference designators. Copying a board places the entire joined assembly and its mounted parts on the right. Wires to separate boards stay on the original drawing. Undo and redo keep the camera steady.

Choose **Power lead** in the parts library and click a socket or empty space. Each click places one lead. Power rails and Arduino ground pins set the initial polarity. Hold Option / Alt to disable snapping. Drag the round symbol to adjust the length and direction, the white dot to reconnect, or the wire to move both ends. Select a lead to edit its polarity and label. Older projects and editable SVGs open with each supply symbol converted to a separate lead.

Choose one of eight directions or click **Auto** in the center to use the socket position. Enter the length in hole pitches. Settings chosen before placement apply to new leads for this session. Editing a selected lead changes only that lead. **Default length** keeps its direction and adjusts the length for the style and socket.

On a Mac trackpad, swipe with two fingers to pan and pinch to zoom around the pointer. You can also hold ⌘ or Ctrl and scroll to zoom. If a mouse wheel pans the canvas, choose **Help → Scrolling → Mouse wheel zoom**. This setting stays in your browser.

Resistors, rectifier diodes, signal diodes and reed switches keep their full length. With adjacent holes, the body shifts to one side and the leads bend back to their holes. Choose **Leads → Always bent** to keep the bend at wider spacings. Use **Flip side** to clear nearby parts.

Capacitor sizes follow capacitance unless you override them. The small and medium limits are 10 nF and 100 nF for ceramics, 10 μF and 100 μF for electrolytics. Each chip starts with a shallow notch, independently of its pin count.

Choose **Book blue** or **White** under **Canvas background** to fill the workspace. Each SVG or PNG export can use book blue, white or transparency independently. The checkerboard appears only in the preview. Older transparent projects display on white and default to transparent export.

## Multiple boards and Arduino

Try the editable [Uno and mini breadboard](docs/examples/uno.svg) and [external part](docs/examples/external.svg) drawings in **New** or open either SVG in the editor.

- Use **Add board** for a 170-hole mini board, a 400- or 830-hole board, a custom board, a detachable rail pair or an Uno R3. Check the option below the cards to start a new drawing with a single board.
- Select the board, rail or Uno and press **R** for a clockwise quarter turn, or choose 0°, 90°, 180° or 270° under **Angle**. Joined boards move and rotate together. Parts keep their original sockets. If the group would overlap a neighbor, the editor slides the rotating group clear.
- New boards have flat edges. If either edge is flat, boards of different lengths can join. Offset or reverse the boards as needed. Edges must overlap by at least three pitches to avoid snapping at corners.
- Turn on **Tabs and slots** in the board panel to add connectors. At 0°, tabs face left and up, slots face right and down. The arrows follow the board. When both boards have connectors, their lengths must match. Align each full edge with tabs facing slots. Changing the main board also sets its mounted, unshared rail pairs facing the same way. Select a rail to change it separately.
- Drag a blank spot to snap a long or short edge into place, or choose a target and side in the panel. Hold Alt to bypass snapping. Copper strips stay electrically separate. Power rails line up by their hole columns when joined end to end.
- Select a rail pair or board to detach a seam. Boards can share one rail pair or retain both pairs side by side. Move any small part spanning that seam first. Only jumpers, speakers, buzzers, batteries and external parts may bridge separate boards. Drag the white dots to reconnect the leads. Drag the external box to reposition it. Double-click to edit text and use `|` for line breaks.
- Press **W** to wire the Uno. Hover for pin names. The main headers, both ICSP headers and the JP2 pads provide 48 contact points. USB-B and DC ports are drawn for orientation. Old drawings migrate on the first structural edit. Reopen multi-board JSON or SVG files in the current editor.

The visual references are figures 6-8, 27-2, 29-2 and 29-9 of the third edition. The boards use a 2.54 mm pitch and approximate case dimensions based on [BB400](https://www.busboard.com/documents/datasheets/BPS-DAT-%28BB400%29-Datasheet.pdf) and [Adafruit](https://www.adafruit.com/product/64). The 400-hole preset measures 54.3 × 84 mm, and the [BB830](https://www.busboard.com/BB830) measures 54.6 × 165.1 mm. The two pairs of power rails use an estimated common center spacing of 44.61 mm for alignment. Their hole counts and end margins follow each model. Uno proportions and pin positions follow the [Uno R3 CAD](https://docs.arduino.cc/hardware/uno-rev3/) and [pinout](https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf).

## Artwork and development

The two built-in styles are drawn in code and inspired by Charles Platt’s *Make: Electronics*. This is an independent project. The public build contains no book pages or extracted component artwork.

Import an optional local artwork JSON file via **Drawing style → Part artwork → Import**. Projects and artwork are processed in the browser. The JSON project does not include the artwork pack. Exported SVGs include the rendered shapes and project metadata.

Run `node build.mjs` to regenerate the site and comparison sheets. The build writes `docs/index.html` for GitHub Pages. If an ignored `artwork.local.json` exists, it is embedded only in the separate local HTML file. Run `node tests/lab.cjs`, `node tests/simulation.cjs`, `node tests/model.cjs`, `node tests/assemblies.cjs`, `node tests/power.cjs` and `node tests/experiments.cjs` with Node.js. The browser tests in `tests/simulation-ui.cjs`, `tests/sim-view.cjs`, `tests/browser.cjs`, `tests/bends-ui.cjs`, `tests/boards.cjs`, `tests/gallery.cjs` and `tests/locales.cjs` also require Playwright and Chrome.

Run `node tests/performance.cjs` to measure drag performance and verify that the editor reuses SVG elements. Pass a previous HTML build as the first argument for comparison.

[Four layouts](四种版式.svg) · [Parts](元件对照.svg) · [Leads](引脚对照.svg) · [Movable bodies](主体位置.svg) · [Chip notches](芯片缺口.svg)
