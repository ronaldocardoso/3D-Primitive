import * as THREE from 'three';
import { clamp, damp, easeInOutCubic, easeOutCubic, lerp, smoothstep } from './utils.js';

function solvePlanarArmIK(targetX, targetY, upperLength, forearmLength) {
  const minimumReach = Math.abs(upperLength - forearmLength) + .002;
  const maximumReach = upperLength + forearmLength - .002;
  const rawDistance = Math.max(.0001, Math.hypot(targetX, targetY));
  const distance = clamp(rawDistance, minimumReach, maximumReach);
  const scale = distance / rawDistance;
  const x = targetX * scale;
  const y = targetY * scale;
  const elbowCosine = clamp(
    (distance * distance - upperLength * upperLength - forearmLength * forearmLength) /
      (2 * upperLength * forearmLength),
    -1,
    1
  );
  const elbow = Math.acos(elbowCosine);
  const targetAngle = Math.atan2(y, x);
  const upperAngle = targetAngle - Math.atan2(
    forearmLength * Math.sin(elbow),
    upperLength + forearmLength * Math.cos(elbow)
  );
  return { shoulder: upperAngle + Math.PI * .5, elbow };
}

export class MohanAnimator {
  constructor(character, options = {}) {
    this.character = character;
    this.reducedMotion = options.reducedMotion || false;
    this.onStateChange = options.onStateChange || (() => {});
    this.state = 'idle';
    this.elapsed = 0;
    this.duration = options.duration || 1.65;
    this.queued = false;
    this.blinkClock = 2.4;
    this.blinkElapsed = -1;
    this.lastBlinkOffset = 0;
    this.doubleBlinkPending = false;
    this.saccadeClock = 1.1;
    this.saccadeX = 0;
    this.saccadeY = 0;
  }

  get performing() { return this.state === 'greeting'; }

  setReducedMotion(value) {
    this.reducedMotion = value;
  }

  greet() {
    if (this.performing) {
      this.queued = true;
      return;
    }
    this.state = 'greeting';
    this.elapsed = 0;
    this.onStateChange('greeting');
  }

  reset() {
    this.state = 'idle';
    this.elapsed = 0;
    this.queued = false;
    this.onStateChange('idle');
  }

  updateBlink(dt, greetingWink) {
    const { face } = this.character;
    this.blinkClock -= dt;
    if (this.blinkClock <= 0 && this.blinkElapsed < 0 && !this.performing) {
      this.blinkElapsed = 0;
      this.lastBlinkOffset += 2.17;
      this.blinkClock = 2.9 + (Math.sin(this.lastBlinkOffset) * .5 + .5) * 3.4;
      this.doubleBlinkPending = Math.sin(this.lastBlinkOffset * 1.63) > .72;
    }

    let blink = 0;
    if (this.blinkElapsed >= 0) {
      this.blinkElapsed += dt;
      const duration = .16 + (Math.sin(this.lastBlinkOffset) * .5 + .5) * .025;
      const p = this.blinkElapsed / duration;
      blink = p < .46 ? smoothstep(0, .46, p) : 1 - smoothstep(.46, 1, p);
      if (p >= 1) {
        this.blinkElapsed = -1;
        if (this.doubleBlinkPending) {
          this.doubleBlinkPending = false;
          this.blinkClock = .12;
        }
      }
    }

    const setEye = (eye, close) => {
      const sealed = smoothstep(.08, .94, close);
      const eyeSurfaceVisible = sealed < .72;
      eye.sclera.scale.y = lerp(.168, .09, sealed);
      eye.upperLid.position.y = lerp(0, -.17, sealed);
      eye.lowerLid.position.y = lerp(0, .135, sealed);
      eye.upperLid.scale.y = lerp(1, .88, sealed);
      eye.lowerLid.scale.y = lerp(1, .92, sealed);
      eye.upperLash.position.y = lerp(0, -.17, sealed);
      eye.upperLash.scale.y = lerp(1, .86, sealed);
      eye.lowerLash.position.y = lerp(0, .13, sealed);
      eye.lowerLash.scale.y = lerp(1, .9, sealed);
      eye.sclera.visible = eyeSurfaceVisible;
      eye.iris.visible = eyeSurfaceVisible;
      eye.lowerLid.visible = true;
      eye.lowerLash.visible = sealed < .68;
    };
    setEye(face.leftEye, blink);
    setEye(face.rightEye, Math.max(blink, greetingWink));
  }

  update(dt, time, interaction) {
    const C = this.character;
    const B = C.base;
    const idleAmount = this.reducedMotion ? .22 : 1;
    const hover = interaction.hovered && !this.performing ? 1 : 0;
    const breathe = Math.sin(time * 1.42) * .012 * idleAmount;
    const sway = Math.sin(time * .58) * .014 * idleAmount;
    const micro = Math.sin(time * .91 + .7) * .008 * idleAmount;

    let greeting = 0;
    let wave = 0;
    let wink = 0;
    let smile = 0;
    let headTilt = 0;
    let lift = 0;
    let armPose = 0;
    let handPose = 0;

    if (this.performing) {
      this.elapsed += dt;
      const duration = this.reducedMotion ? .9 : this.duration;
      const p = clamp(this.elapsed / duration, 0, 1);
      const rise = smoothstep(.02, .3, p);
      const fall = 1 - smoothstep(.72, 1, p);
      greeting = rise * fall * (this.reducedMotion ? .42 : 1);
      wave = Math.sin(Math.max(0, p - .27) * Math.PI * 7.2) * smoothstep(.25, .39, p) * (1 - smoothstep(.68, .86, p));
      wink = smoothstep(.31, .4, p) * (1 - smoothstep(.52, .63, p));
      smile = smoothstep(.13, .33, p) * (1 - smoothstep(.78, 1, p));
      headTilt = easeInOutCubic(Math.min(p / .42, 1)) * fall;
      lift = Math.sin(p * Math.PI) * (this.reducedMotion ? .25 : 1);
      const armReach = this.reducedMotion ? .5 : 1;
      armPose = smoothstep(.05, .34, p) * (1 - smoothstep(.72, .98, p)) * armReach;
      handPose = smoothstep(.12, .28, p) * (1 - smoothstep(.8, .98, p)) * armReach;

      if (p >= 1) {
        if (this.queued) {
          this.queued = false;
          this.elapsed = 0;
        } else {
          this.state = 'idle';
          this.elapsed = 0;
          this.onStateChange(interaction.hovered ? 'ready' : 'idle');
        }
      }
    }

    C.root.position.y = B.rootY + Math.sin(time * 1.42) * .006 * idleAmount + lift * .015;
    C.torso.position.y = B.torsoY - greeting * .025;
    C.torso.rotation.z = sway * .55 - greeting * .012;
    C.torso.rotation.x = breathe * .13;
    C.chest.scale.set(
      B.chestScale.x * (1 + breathe * .18),
      B.chestScale.y * (1 + breathe),
      B.chestScale.z * (1 + breathe * .34)
    );

    const targetYaw = this.performing ? -.02 : interaction.pointer.x * .07 * hover + Math.sin(time * .43) * .018 * idleAmount;
    const targetPitch = this.performing ? -.02 : -interaction.pointer.y * .045 * hover + Math.sin(time * .67) * .01 * idleAmount;
    C.headRig.rotation.y = damp(C.headRig.rotation.y, targetYaw + greeting * .035, 8, dt);
    C.headRig.rotation.x = damp(C.headRig.rotation.x, targetPitch - greeting * .025, 8, dt);
    C.headRig.rotation.z = damp(C.headRig.rotation.z, sway * -.42 - headTilt * .105, 8, dt);
    C.headRig.position.y = B.headPosition.y + breathe * .25 + lift * .035;

    const upperLength = .86;
    const forearmLength = .75;
    const restWristX = upperLength * Math.sin(B.rightShoulder.z) +
      forearmLength * Math.sin(B.rightShoulder.z + B.rightElbow.z);
    const restWristY = -upperLength * Math.cos(B.rightShoulder.z) -
      forearmLength * Math.cos(B.rightShoulder.z + B.rightElbow.z);
    const trajectoryArc = Math.sin(armPose * Math.PI);
    const wristX = lerp(restWristX, 1.08, armPose) + trajectoryArc * .14;
    const wristY = lerp(restWristY, .56, armPose) + trajectoryArc * .18;
    const armSolution = solvePlanarArmIK(wristX, wristY, upperLength, forearmLength);
    const shoulderTarget = armSolution.shoulder;
    const elbowTarget = armSolution.elbow;
    const wristTarget = B.rightWrist.z + (.06 - B.rightWrist.z) * handPose + wave * .12;
    C.rightArm.shoulder.rotation.z = damp(C.rightArm.shoulder.rotation.z, shoulderTarget + micro, 13, dt);
    C.rightArm.shoulder.rotation.x = damp(C.rightArm.shoulder.rotation.x, .02 - armPose * .11, 11, dt);
    C.rightArm.elbow.rotation.z = damp(C.rightArm.elbow.rotation.z, elbowTarget, 14, dt);
    C.rightArm.wrist.rotation.z = damp(C.rightArm.wrist.rotation.z, wristTarget, 16, dt);
    C.rightArm.wrist.rotation.y = damp(C.rightArm.wrist.rotation.y, handPose * -.18, 12, dt);
    C.rightArm.hand.rotation.x = -handPose * .08;
    C.rightArm.hand.rotation.y = handPose * -.08 + wave * .13;
    C.rightArm.hand.rotation.z = -handPose * .035 + wave * .05;
    C.rightArm.fingers.forEach((finger, index) => {
      finger.rotation.x = -.055 + handPose * (.015 + index * .003) + Math.sin(time * 1.1 + index) * .004 * idleAmount;
    });
    if (C.rightArm.relaxedHand) {
      C.rightArm.hand.visible = handPose > .08;
      C.rightArm.relaxedHand.visible = handPose <= .08;
    }

    C.leftArm.shoulder.rotation.z = B.leftShoulder.z + Math.sin(time * .62) * .008 * idleAmount - greeting * .03;
    C.leftArm.elbow.rotation.z = B.leftElbow.z + Math.sin(time * .72 + .8) * .005 * idleAmount;
    C.leftArm.wrist.rotation.y = Math.sin(time * .54) * .012 * idleAmount;
    C.bucket.bucket.rotation.x = B.bucketRotation.x + Math.sin(time * .68) * .008 * idleAmount;
    C.bucket.bucket.rotation.z = B.bucketRotation.z + Math.sin(time * .82 + .4) * .014 * idleAmount - greeting * .035;
    C.bucket.water.scale.set(1 + Math.sin(time * 1.15) * .008 * idleAmount, 1 + Math.cos(time * .96) * .006 * idleAmount, 1);
    C.bucket.water.rotation.z = Math.sin(time * .74) * .012 * idleAmount;

    this.saccadeClock -= dt;
    if (this.saccadeClock <= 0 && !this.performing && !hover) {
      this.lastBlinkOffset += 1.31;
      this.saccadeX = Math.sin(this.lastBlinkOffset * 1.7) * .009;
      this.saccadeY = Math.cos(this.lastBlinkOffset * 2.1) * .005;
      this.saccadeClock = 1.25 + (Math.sin(this.lastBlinkOffset * .73) * .5 + .5) * 2.1;
    }
    const eyeX = this.performing ? 0 : interaction.pointer.x * .022 * hover + this.saccadeX * (1 - hover);
    const eyeY = this.performing ? 0 : interaction.pointer.y * .014 * hover + this.saccadeY * (1 - hover);
    for (const eye of [C.face.leftEye, C.face.rightEye]) {
      eye.iris.position.x = damp(eye.iris.position.x, eyeX, 12, dt);
      eye.iris.position.y = damp(eye.iris.position.y, eyeY, 12, dt);
    }

    C.face.leftBrow.rotation.z = -.015 + smile * .06;
    C.face.rightBrow.rotation.z = -.015 - wink * .22;
    C.face.rightBrow.position.y = .77 - wink * .06;
    C.face.cheekL.scale.x = .19 * (1 + smile * .08);
    C.face.cheekR.scale.x = .19 * (1 + smile * .12 + wink * .05);
    C.face.cheekL.scale.y = .105 * (1 + smile * .18);
    C.face.cheekR.scale.y = .105 * (1 + smile * .22 + wink * .12);
    C.face.mouthRig.scale.set(
      B.mouthScale.x * (1 + smile * .1),
      B.mouthScale.y * (1 + smile * .18),
      B.mouthScale.z
    );
    C.face.mouthRig.position.y = B.mouthPosition.y + smile * .016;
    C.face.mouthRig.rotation.z = -headTilt * .018;

    this.updateBlink(dt, wink);
    C.hair.tufts.forEach((tuft, index) => {
      const base = tuft.userData.baseRotation;
      tuft.rotation.x = base.x + Math.sin(time * .72 + index * .41) * .0045 * idleAmount - C.headRig.rotation.x * .025;
      tuft.rotation.z = base.z + Math.sin(time * .55 + index * .7) * .0035 * idleAmount - C.headRig.rotation.y * .025;
    });

    C.waterDrips.forEach((drop, index) => {
      const cycle = (time * drop.userData.speed + drop.userData.phase) % 1;
      const fall = smoothstep(0, 1, cycle);
      const presence = drop.userData.pulse
        ? smoothstep(drop.userData.appearStart, drop.userData.appearEnd, cycle)
          * (1 - smoothstep(drop.userData.fadeStart, drop.userData.fadeEnd, cycle))
        : 1;
      drop.position.x = drop.userData.baseX + Math.sin(cycle * Math.PI) * drop.userData.drift;
      drop.position.y = drop.userData.baseY - fall * drop.userData.travel;
      drop.scale.x = drop.userData.baseScaleX * (1 + Math.sin(cycle * Math.PI) * .12) * presence;
      drop.scale.y = drop.userData.baseScaleY * (1 - cycle * .22) * presence;
      drop.visible = presence > .025;
      drop.rotation.z = drop.userData.baseRotation + Math.sin(time * 1.7 + index * 1.9) * drop.userData.wobble;
    });

    return { greeting, wave, wink, smile };
  }
}
