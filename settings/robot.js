// Coordinates are in the original placard's intrinsic pixel space.
// Negative y coordinates are reserved above the placard; the camera never moves.
// Rectangles and pivots can be edited without changing gameplay or image bytes.
const workshopRobotStyle=Object.freeze({
  housing:{width:1897,height:829},
  scene:{x:-240,y:-430,width:2377,height:1259},
  bodyPivot:[1640,270],
  parts:{
    shell:{art:'robot-body',layer:'back',rect:[1240,-420,760,773]},
    eyeLeft:{art:'robot-eye-left',layer:'back',rect:[1459,-259,132,158]},
    eyeRight:{art:'robot-eye-right',layer:'back',rect:[1577,-224,139,158]},
    browLeft:{art:'robot-brow-left',layer:'back',rect:[1460,-302,112,57]},
    browRight:{art:'robot-brow-right',layer:'back',rect:[1588,-273,113,65]},
    topGrip:{art:'robot-grip-top',layer:'front',rect:[1260,-35,220,133],pivot:[1384,-10]},
    sideGrip:{art:'robot-grip-side',layer:'front',rect:[1725,225,195,138],pivot:[1870,310]},
    // Spare fingers for later expressive hand poses. Hidden in neutral to avoid
    // doubling the baked fingers on each grip.
    fingerLeft:{art:'robot-finger-left',layer:'front',rect:[1300,0,65,67],pivot:[1315,14]},
    fingerRight:{art:'robot-finger-right',layer:'front',rect:[1755,245,65,60],pivot:[1795,266]}
  },
  neutral:{
    body:{x:0,y:0,angle:0,scale:1,opacity:1},
    fingerLeft:{opacity:0},fingerRight:{opacity:0}
  }
});
