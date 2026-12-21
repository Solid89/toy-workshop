// All durations are milliseconds, all sprite offsets are intrinsic placard pixels.
// Pose coefficients are independent of physics, countdown, and image geometry.
const workshopRobotMotionStyle=Object.freeze({
  timing:{blinkEveryMs:3600,blinkMs:300,idleEveryMs:5600,idlePulseMs:1200,
    worryPulseMs:1800,worryPulseDelayMs:250,winMs:1400,retreatMs:800,transitionMs:100},
  worry:{seconds:15,urgentSeconds:6,fraction:.4,urgentFraction:.16},
  tracking:{eyeX:12,eyeY:12,browX:3},
  idle:{bodyY:7,bodyAngle:.7,gripAngle:2},
  concern:{browY:6,browAngle:12,eyeScale:1.06,gripAngle:4,fingerAngle:8},
  urgent:{browY:10,browAngle:23,eyeScale:1.13,gripAngle:7,fingerAngle:13},
  celebration:{bodyY:20,bodyAngle:1.5,browY:16,gripAngle:10,fingerAngle:12},
  retreat:{x:-355,y:590,scale:.72,angle:-3}
});
