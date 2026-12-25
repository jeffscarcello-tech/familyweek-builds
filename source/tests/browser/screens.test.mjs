// Every screen and pop-up through the layout checker (layout-check.mjs): overlaps, covered buttons, cut-off words, notch, 320 px. Run: node source/tests/browser/screens.test.mjs [plain|long|xl|none|lots|kid]
process.env.TOUR = 'check'; await import('./tour.test.mjs');
