import * as THREE from 'three';
import { clamp, damp, easeInOutCubic, easeOutCubic, lerp, smoothstep } from './utils.js';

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
      this.blinkClock = 3.2 + (Math.sin(this.lastBlinkOffset += 2.17) * .5 + .5) * 2.2;
    }

    let blink = 0;
    if (this.blinkElapsed >= 0) {
      this.blinkElapsed += dt;
      const p = this.blinkElapsed / .2;
      blink = p < .44 ? smoothstep(0, .44, p) : 1 - smoothstep(.44, 1, p);
      if (p >= 1) this.blinkElapsed = -1;
    }

    const setEye = (eye, close) => {
      eye.sclera.scale.y = lerp(.158, .014, close);
      eye.upperLid.position.y = lerp(.174, .041, close);
      eye.lowerLid.position.y = lerp(-.163, -.041, close * .82);
      eye.upperLid.scale.y = lerp(.038, .05, close);
      eye.lowerLid.scale.y = lerp(.026, .038, close);
      eye.upperLash.position.y = lerp(0, -.025, close);
      eye.upperLash.scale.y = lerp(1, .18, close);
      eye.lowerLash.position.y = lerp(0, .07, close * .7);
      eye.lowerLash.scale.y = lerp(1, .55, close);
      eye.lowerLash.visible = close < .58;
      eye.iris.visible = close < .78;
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
    C.headRig.rotation.z = damp(C.headRig.rotation.z, sway * -.42 - headTilt * .085, 8, dt);
    C.headRig.position.y = B.headPosition.y + breathe * .25 + lift * .035;

    const shoulderTarget = B.rightShoulder.z + (2.25 - B.rightShoulder.z) * greeting;
    const elbowTarget = B.rightElbow.z + (-1.05 - B.rightElbow.z) * greeting;
    const wristTarget = B.rightWrist.z + (1.94 - B.rightWrist.z) * greeting + wave * .14;
    C.rightArm.shoulder.rotation.z = damp(C.rightArm.shoulder.rotation.z, shoulderTarget + micro, 13, dt);
    C.rightArm.shoulder.rotation.x = damp(C.rightArm.shoulder.rotation.x, .02 - greeting * .18, 11, dt);
    C.rightArm.elbow.rotation.z = damp(C.rightArm.elbow.rotation.z, elbowTarget, 14, dt);
    C.rightArm.wrist.rotation.z = damp(C.rightArm.wrist.rotation.z, wristTarget, 16, dt);
    C.rightArm.wrist.rotation.y = damp(C.rightArm.wrist.rotation.y, greeting * -.18, 12, dt);
    C.rightArm.hand.rotation.y = wave * .1;
    if (C.rightArm.relaxedHand) {
      C.rightArm.hand.visible = greeting > .12;
      C.rightArm.relaxedHand.visible = greeting <= .12;
    }

    C.leftArm.shoulder.rotation.z = B.leftShoulder.z + Math.sin(time * .62) * .008 * idleAmount - greeting * .03;
    C.leftArm.elbow.rotation.z = B.leftElbow.z + Math.sin(time * .72 + .8) * .005 * idleAmount;
    C.leftArm.wrist.rotation.y = Math.sin(time * .54) * .012 * idleAmount;
    C.bucket.bucket.rotation.x = B.bucketRotation.x + Math.sin(time * .68) * .008 * idleAmount;
    C.bucket.bucket.rotation.z = B.bucketRotation.z + Math.sin(time * .82 + .4) * .014 * idleAmount - greeting * .035;

    const eyeX = this.performing ? 0 : interaction.pointer.x * .022 * hover + Math.sin(time * 1.7) * Math.sin(time * .31) * .006 * idleAmount;
    const eyeY = this.performing ? 0 : interaction.pointer.y * .014 * hover + Math.cos(time * 1.23) * Math.sin(time * .27) * .004 * idleAmount;
    for (const eye of [C.face.leftEye, C.face.rightEye]) {
      eye.iris.position.x = damp(eye.iris.position.x, eyeX, 12, dt);
      eye.iris.position.y = damp(eye.iris.position.y, eyeY, 12, dt);
    }

    C.face.leftBrow.rotation.z = -.015 + smile * .035;
    C.face.rightBrow.rotation.z = -.015 - wink * .18;
    C.face.rightBrow.position.y = .77 - wink * .06;
    C.face.cheekL.scale.y = .085 * (1 + smile * .08);
    C.face.cheekR.scale.y = .085 * (1 + smile * .12 + wink * .12);
    C.face.mouthRig.scale.set(
      B.mouthScale.x * (1 + smile * .1),
      B.mouthScale.y * (1 + smile * .2),
      B.mouthScale.z
    );
    C.face.mouthRig.position.y = B.mouthPosition.y + smile * .018;
    C.face.mouthRig.rotation.z = -headTilt * .018;

    this.updateBlink(dt, wink);
    C.hair.tufts.forEach((tuft, index) => {
      const base = tuft.userData.baseRotation;
      tuft.rotation.x = base.x + Math.sin(time * .72 + index * .41) * .0045 * idleAmount - C.headRig.rotation.x * .025;
      tuft.rotation.z = base.z + Math.sin(time * .55 + index * .7) * .0035 * idleAmount - C.headRig.rotation.y * .025;
    });

    return { greeting, wave, wink, smile };
  }
}
