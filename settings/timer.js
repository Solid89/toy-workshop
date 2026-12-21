// Presentation calibrated in the approved placard's intrinsic 1897 x 829 pixels.
// Change these values independently of gameplay countdown duration.
const workshopTimerStyle=Object.freeze({
  width:1897,height:829,
  digitCenter:[948.5,406],
  digitScale:1.92,
  digitMaxWidth:1060,
  digitAdvance:112,
  colonAdvance:48,
  glyphHeight:150,
  digitStroke:25,
  digitDepth:5,
  lensStroke:32,
  lensGlowWidth:42,
  criticalSeconds:10,
  amberSecondsPerLens:4.5,
  partialMinOpacity:.55,
  // Clockwise from the upper-right curve: red reserve, then amber perimeter.
  // Each centerline fits inside the corresponding baked, inactive lens.
  lenses:[
    'M1507 220 Q1558 258 1581 316',
    'M1597 376 V440',
    'M1581 499 Q1557 555 1507 595',
    'M1317 624 H1447',
    'M1095 624 H1248',
    'M873 624 H1025',
    'M651 624 H804',
    'M450 624 H581',
    'M392 595 Q340 556 315 499',
    'M301 440 V376',
    'M315 316 Q340 258 392 220',
    'M450 191 H581',
    'M651 190 H804',
    'M873 190 H1025',
    'M1095 190 H1248',
    'M1317 191 H1447'
  ]
});
