const L = {
  nose: 0,
  lShoulder: 11,
  rShoulder: 12,
  lElbow: 13,
  rElbow: 14,
  lWrist: 15,
  rWrist: 16,
  lHip: 23,
  rHip: 24,
  lKnee: 25,
  rKnee: 26,
  lAnkle: 27,
  rAnkle: 28,
  lHeel: 29,
  rHeel: 30,
  lFoot: 31,
  rFoot: 32,
}

export function pt(lm, i) {
  const p = lm?.[i]
  if (!p) return null
  return { x: p.x, y: p.y, z: p.z ?? 0, v: p.visibility ?? 1 }
}

export function mid(a, b) {
  if (!a || !b) return null
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, v: Math.min(a.v, b.v) }
}

export function dist(a, b) {
  if (!a || !b) return 0
  const dx = a.x - b.x
  const dy = a.y - b.y
  const dz = (a.z ?? 0) - (b.z ?? 0)
  return Math.hypot(dx, dy, dz)
}

export function dist2(a, b) {
  if (!a || !b) return 0
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function angleDeg(a, b, c) {
  if (!a || !b || !c) return null
  const ab = { x: a.x - b.x, y: a.y - b.y, z: (a.z ?? 0) - (b.z ?? 0) }
  const cb = { x: c.x - b.x, y: c.y - b.y, z: (c.z ?? 0) - (b.z ?? 0) }
  const dot = ab.x * cb.x + ab.y * cb.y + ab.z * cb.z
  const mag = Math.hypot(ab.x, ab.y, ab.z) * Math.hypot(cb.x, cb.y, cb.z)
  if (!mag) return null
  const clamped = Math.min(1, Math.max(-1, dot / mag))
  return (Math.acos(clamped) * 180) / Math.PI
}

function torsoAxes(shoulders, hips) {
  if (!shoulders || !hips) return { sag: 0, lat: 0, dir: 'upright' }
  const dy = Math.abs(hips.y - shoulders.y) || 1e-6
  const lat = (Math.atan2(shoulders.x - hips.x, dy) * 180) / Math.PI
  const sag = (Math.atan2((hips.z ?? 0) - (shoulders.z ?? 0), dy) * 180) / Math.PI
  const latAbs = Math.abs(lat)
  const sagAbs = Math.abs(sag)
  let dir = 'upright'
  if (sagAbs < 12 && latAbs < 10) dir = 'upright'
  else if (sagAbs >= latAbs) dir = sag > 0 ? 'forward' : 'back'
  else dir = lat > 0 ? 'left' : 'right'
  return { sag, lat, dir }
}

export function jointsFrom(image, world) {
  const W = (i) => pt(world, i)
  const I = (i) => pt(image, i)
  const A = (i) => W(i) || I(i)
  const ls = I(L.lShoulder) || W(L.lShoulder)
  const rs = I(L.rShoulder) || W(L.rShoulder)
  const lh = I(L.lHip) || W(L.lHip)
  const rh = I(L.rHip) || W(L.rHip)
  const lk = I(L.lKnee) || W(L.lKnee)
  const rk = I(L.rKnee) || W(L.rKnee)
  const la = I(L.lAnkle) || W(L.lAnkle)
  const ra = I(L.rAnkle) || W(L.rAnkle)
  const le = I(L.lElbow) || W(L.lElbow)
  const re = I(L.rElbow) || W(L.rElbow)
  const lw = I(L.lWrist) || W(L.lWrist)
  const rw = I(L.rWrist) || W(L.rWrist)
  const shoulders = mid(ls, rs)
  const hips = mid(lh, rh)
  const shW = mid(W(L.lShoulder), W(L.rShoulder))
  const hpW = mid(W(L.lHip), W(L.rHip))
  const axis = torsoAxes(
    shoulders && shW ? { ...shoulders, z: shW.z } : shoulders,
    hips && hpW ? { ...hips, z: hpW.z } : hips
  )
  return {
    kneeL: angleDeg(A(L.lHip), A(L.lKnee), A(L.lAnkle)),
    kneeR: angleDeg(A(L.rHip), A(L.rKnee), A(L.rAnkle)),
    hipL: angleDeg(A(L.lShoulder), A(L.lHip), A(L.lKnee)),
    hipR: angleDeg(A(L.rShoulder), A(L.rHip), A(L.rKnee)),
    elbowL: angleDeg(A(L.lShoulder), A(L.lElbow), A(L.lWrist)),
    elbowR: angleDeg(A(L.rShoulder), A(L.rElbow), A(L.rWrist)),
    shoulderL: angleDeg(A(L.lElbow), A(L.lShoulder), A(L.lHip)),
    shoulderR: angleDeg(A(L.rElbow), A(L.rShoulder), A(L.rHip)),
    torso: Math.abs(axis.sag),
    torsoSag: axis.sag,
    torsoLat: axis.lat,
    torsoDir: axis.dir,
    shinL: shinTilt(lk, la),
    shinR: shinTilt(rk, ra),
    kneeGap: lk && rk ? dist2(lk, rk) : null,
    ankleGap: la && ra ? dist2(la, ra) : null,
    hipGap: lh && rh ? dist2(lh, rh) : null,
    wristMid: mid(lw, rw),
    ankleMid: mid(la, ra),
    shoulders,
    hips,
    lk,
    rk,
    la,
    ra,
    lh,
    rh,
    ls,
    rs,
    le,
    re,
    lw,
    rw,
    imgL: lh,
    imgR: rh,
    imgLk: lk,
    imgRk: rk,
    imgLa: la,
    imgRa: ra,
  }
}

function shinTilt(knee, ankle) {
  if (!knee || !ankle) return null
  const dx = ankle.x - knee.x
  const dy = ankle.y - knee.y
  return (Math.atan2(Math.abs(dx), Math.abs(dy) || 1e-6) * 180) / Math.PI
}

function scoreRange(value, ideal, width, invert = false) {
  if (value == null) return { score: 0, value, status: 'unknown' }
  const delta = Math.abs(value - ideal)
  const raw = Math.max(0, 100 - (delta / width) * 100)
  const score = invert ? 100 - raw : raw
  let status = 'good'
  if (score < 55) status = 'poor'
  else if (score < 78) status = 'fair'
  return { score: Math.round(score), value, status }
}

function clamp(n, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n))
}

const CHECKS = {
  squatDepth(j) {
    const knee = avg(j.kneeL, j.kneeR)
    const result = scoreRange(knee, 88, 28)
    let issue = 'Depth is in the training zone.'
    let severity = 'low'
    if (knee > 118) {
      issue = `High squat — knees ~${Math.round(knee)}°. Hip crease sits above the knee, so glutes stay unloaded.`
      severity = 'high'
      result.score = Math.min(result.score, 48)
    } else if (knee > 100) {
      issue = `Shallow — knees ~${Math.round(knee)}°. Sit until the hip crease meets the knee without collapsing the chest.`
      severity = 'medium'
    } else if (knee < 62) {
      issue = `Too deep — knees ~${Math.round(knee)}°. Own parallel first and keep the lumbar long.`
      severity = 'medium'
    }
    return pack('Squat depth', 'Knees / hips', result, issue, severity, {
      expected: 'Quads + glutes sharing the bottom',
      compensation: 'Quad-dominant bounce or lumbar flexion',
      injury: 'Patellar overload if high and forward; lumbar strain if too deep and rounded.',
    })
  },
  kneeTracking(j) {
    const track = kneeValgus(j)
    const valgus = track.valgus
    const result = scoreRange(valgus, 0, 0.12, false)
    result.score = clamp(100 - valgus * 520)
    let severity = 'low'
    let issue = 'Knees are tracking over the mid-foot.'
    if (valgus > 0.07 && track.side !== 'none') {
      severity = 'high'
      issue =
        track.side === 'both'
          ? 'Both knees are inside the hip–ankle line. Spread the floor and stack each knee over the second toe.'
          : `${track.side[0].toUpperCase() + track.side.slice(1)} knee is collapsing inside the hip–ankle line. Stack it over the mid-foot.`
    } else if (valgus > 0.045 && track.side !== 'none') {
      severity = 'medium'
      issue = `Mild inward drift on the ${track.side} knee, off the hip–ankle line. Spread the floor, don’t lean sideways.`
    }
    return pack('Knee tracking', 'Knees', { ...result, value: valgus }, issue, severity, {
      expected: 'Glute medius + VMO steering the femur',
      compensation: 'Adductors and IT band pulling the knee in',
      injury: 'ACL / MCL irritation and patellofemoral pain if repeated under load.',
    })
  },
  torsoBrace(j) {
    const sag = j.torsoSag ?? 0
    const lat = j.torsoLat ?? 0
    const latAbs = Math.abs(lat)
    const result = scoreRange(Math.abs(sag), 22, 24)
    let issue = 'Torso is stacked. Hips and ribs are moving in the same plane.'
    let severity = 'low'
    if (latAbs > 16 && latAbs >= Math.abs(sag) - 2) {
      severity = latAbs > 24 ? 'high' : 'medium'
      issue =
        lat > 0
          ? `Side-bending ~${Math.round(latAbs)}° left. Bring the ribs over the pelvis so the fold is forward, not sideways.`
          : `Side-bending ~${Math.round(latAbs)}° right. Bring the ribs over the pelvis so the fold is forward, not sideways.`
      result.score = Math.min(result.score, latAbs > 24 ? 48 : 62)
    } else if (sag > 48) {
      severity = 'high'
      issue = `Folding ~${Math.round(sag)}° forward. Lumbar extensors are doing work the legs should own.`
      result.score = Math.min(result.score, 52)
    } else if (sag < -16) {
      severity = 'medium'
      issue = `Arching ~${Math.round(Math.abs(sag))}° back. Ribs are flaring — drop them onto the pelvis.`
    } else if (Math.abs(sag) < 8 && (avg(j.kneeL, j.kneeR) ?? 180) < 140) {
      issue = 'Chest is too upright for this depth. A slight athletic lean at the hips is fine.'
      severity = 'low'
    }
    return pack('Torso brace', 'Spine', result, issue, severity, {
      expected: 'Anterior core + erectors co-contracting',
      compensation: 'Hip flexors and lumbar extensors taking over',
      injury: 'Disc shear if the brace is lost at the bottom.',
    })
  },
  heelContact(j) {
    const heels = [j.la, j.ra, ptFrom(j, 'lHeel'), ptFrom(j, 'rHeel')]
    const lift = heelLift(j)
    const result = { score: clamp(100 - lift * 700), value: lift, status: lift > 0.03 ? 'poor' : 'good' }
    const severity = lift > 0.035 ? 'high' : lift > 0.02 ? 'medium' : 'low'
    const issue =
      lift > 0.02
        ? 'Heels peeling — weight on the toes. Posterior chain cannot push, so the knees shoot forward.'
        : 'Heels are rooted. Mid-foot pressure is available.'
    return pack('Heel contact', 'Ankles / feet', result, issue, severity, {
      expected: 'Soleus and glutes owning the floor',
      compensation: 'Quads and calves overworking',
      injury: 'Achilles irritation and anterior knee pain.',
    }, heels)
  },
  symmetry(j) {
    const diffs = [
      Math.abs((j.kneeL ?? 0) - (j.kneeR ?? 0)),
      Math.abs((j.hipL ?? 0) - (j.hipR ?? 0)),
      Math.abs((j.elbowL ?? 0) - (j.elbowR ?? 0)),
    ]
    const diff = Math.max(...diffs)
    const result = { score: clamp(100 - diff * 1.6), value: diff, status: diff > 18 ? 'poor' : 'good' }
    const severity = diff > 28 ? 'high' : diff > 18 ? 'medium' : 'low'
    const issue =
      diff > 18
        ? `Left-right split is ${diff.toFixed(0)}°. The stronger side is likely covering for a lagging hip or shoulder.`
        : 'Left and right joints are sharing the work.'
    return pack('Left-right symmetry', 'Kinetic chain', result, issue, severity, {
      expected: 'Even hip and shoulder output',
      compensation: 'Dominant-side takeover',
      injury: 'Overuse on the strong side, instability on the weak side.',
    })
  },
  hingeSpine(j) {
    const hip = avg(j.hipL, j.hipR)
    const torso = j.torso ?? 40
    const stacked = Math.abs((j.ls?.x ?? 0) - (j.lh?.x ?? 0))
    const result = scoreRange(hip, 95, 30)
    let issue = 'The hinge is coming from the hips with a long spine.'
    let severity = 'low'
    if (torso < 18 && hip > 150) {
      issue = 'This looks like a squat-hinge hybrid. Push the hips back further and keep a soft, still knee.'
      severity = 'medium'
      result.score = 58
    }
    if (stacked > 0.18 && torso > 35) {
      issue = 'The shoulders are drifting in front of the hips and the lumbar is likely rounding. Pack the lats and keep the chest proud without looking up.'
      severity = 'high'
      result.score = Math.min(result.score, 44)
    }
    return pack('Hip hinge & spine', 'Hips / lumbar', result, issue, severity, {
      expected: 'Hamstrings and glutes loading as the hips travel back',
      compensation: 'Erectors and traps yanking the weight',
      injury: 'Lumbar flexion under load is the classic disc-risk pattern.',
    })
  },
  barPath(j) {
    const wrists = j.wristMid
    const ankles = j.ankleMid
    const offset = wrists && ankles ? Math.abs(wrists.x - ankles.x) : 0
    const result = { score: clamp(100 - offset * 420), value: offset, status: offset > 0.08 ? 'poor' : 'good' }
    const severity = offset > 0.1 ? 'high' : offset > 0.06 ? 'medium' : 'low'
    const issue =
      offset > 0.06
        ? 'The load is drifting away from mid-foot. That lengthens the lever on the lumbar spine and dumps the lats.'
        : 'Load is stacked over mid-foot — efficient bar path.'
    return pack('Load path', 'Bar / wrists', result, issue, severity, {
      expected: 'Lats keeping the load close',
      compensation: 'Arms pulling, hips shooting up',
      injury: 'Shear through the lumbar segments.',
    })
  },
  hipKneeShare(j) {
    const hip = avg(j.hipL, j.hipR)
    const knee = avg(j.kneeL, j.kneeR)
    const share = (180 - hip) / Math.max(1, 180 - knee)
    const result = scoreRange(share, 1.15, 0.7)
    let issue = 'Hips and knees are sharing the hinge correctly.'
    let severity = 'low'
    if (share < 0.7) {
      issue = 'Knees are bending more than the hips. This is a squatty deadlift — hamstrings are not the prime movers.'
      severity = 'medium'
    } else if (share > 1.8) {
      issue = 'Hips are shooting up. The back is becoming the prime mover instead of the legs.'
      severity = 'high'
      result.score = 46
    }
    return pack('Hip–knee share', 'Posterior chain', result, issue, severity, {
      expected: 'Glutes + hamstrings',
      compensation: 'Spinal erectors',
      injury: 'Low-back strain if hips rise first.',
    })
  },
  shoulderPack(j) {
    const shrug = Math.abs((j.ls?.y ?? 0) - (j.ls?.y ?? 0))
    const neck = j.ls && j.rs && j.shoulders ? Math.abs((j.ls.y + j.rs.y) / 2 - (ptFrom(j, 'nose')?.y ?? j.shoulders.y)) : 0.2
    const result = { score: clamp(100 - Math.abs(neck - 0.18) * 280), value: neck, status: 'good' }
    const shrugging = (j.ls && j.hips) ? (j.hips.y - j.ls.y) < 0.18 : false
    let issue = 'Shoulders are packed: depressed and slightly retracted.'
    let severity = 'low'
    if (shrugging) {
      issue = 'Upper traps are shrugging. The glenoid is no longer a stable platform, so the rotator cuff is hanging on.'
      severity = 'high'
      result.score = 50
    }
    return pack('Shoulder packing', 'Scapulae', result, issue, severity, {
      expected: 'Lower traps + serratus setting the scapula',
      compensation: 'Upper trapezius dominance',
      injury: 'Impingement and AC-joint irritation.',
    }, [shrug])
  },
  lungeStack(j) {
    const frontKnee = Math.min(j.kneeL ?? 180, j.kneeR ?? 180)
    const result = scoreRange(frontKnee, 95, 25)
    let issue = 'The front shin is stacked and both knees are sharing 90°.'
    let severity = 'low'
    const kneeOverToe = Math.max(j.shinL ?? 0, j.shinR ?? 0)
    if (kneeOverToe > 28) {
      issue = 'Front knee is shooting far past the toes with a short step. The heel unloads and the patella takes the set.'
      severity = 'high'
      result.score = 49
    }
    return pack('Lunge stack', 'Front leg', result, issue, severity, {
      expected: 'Front glute and quad',
      compensation: 'Back-leg hip flexor yanking the pelvis',
      injury: 'Patellar tendinopathy from a short, choppy step.',
    })
  },
  bridgeExtension(j) {
    const hip = avg(j.hipL, j.hipR)
    const result = scoreRange(hip, 168, 18)
    let issue = 'Hips are extending through the glutes.'
    let severity = 'low'
    if (hip < 150) {
      issue = 'The bridge is short. You are not reaching full hip extension, so the glutes never become the prime mover.'
      severity = 'medium'
    }
    if ((j.torso ?? 0) > 20 && hip > 160) {
      issue = 'You are finishing with lumbar hyperextension instead of hip extension. Ribs are flaring; glutes are quiet.'
      severity = 'high'
      result.score = 47
    }
    return pack('Hip extension', 'Glutes', result, issue, severity, {
      expected: 'Gluteus maximus lockout',
      compensation: 'Lumbar extensors',
      injury: 'Facet irritation and hamstring cramp.',
    })
  },
  ribFlare(j) {
    const torso = j.torso ?? 10
    const flare = torso
    const result = scoreRange(flare, 8, 16)
    let issue = 'Ribcage is stacked over the pelvis.'
    let severity = 'low'
    if (torso > 22) {
      issue = 'Rib flare / lumbar extension. The anterior core has lost the brace, so the low back is hanging on the ligaments.'
      severity = 'high'
      result.score = 51
    }
    return pack('Rib-pelvis stack', 'Core', result, issue, severity, {
      expected: 'Transverse abdominis + obliques',
      compensation: 'Erector spinae and hip flexors',
      injury: 'Extension-based lumbar pain.',
    })
  },
  pressPath(j) {
    const elbows = avg(j.elbowL, j.elbowR)
    const result = scoreRange(elbows, 90, 35)
    let issue = 'Pressing path is stacked: wrists over elbows.'
    let severity = 'low'
    if (elbows < 55) {
      issue = 'Elbows are collapsing into the sides. Triceps take over and the pecs lose mechanical tension.'
      severity = 'medium'
    } else if (elbows > 145) {
      issue = 'Elbows are flared to the ears. The shoulder joint is in a high-risk internally rotated position.'
      severity = 'high'
      result.score = 42
    }
    return pack('Press path', 'Shoulders / elbows', result, issue, severity, {
      expected: 'Pecs + triceps with a stable scapular base',
      compensation: 'Anterior deltoid and upper trap',
      injury: 'Anterior shoulder impingement.',
    })
  },
  elbowTuck(j) {
    const sh = avg(j.shoulderL, j.shoulderR)
    const result = scoreRange(sh, 55, 30)
    const severity = sh > 95 ? 'high' : sh > 75 ? 'medium' : 'low'
    const issue =
      sh > 80
        ? 'Upper arms are too open. Tuck the elbows about 45–70° from the torso to spare the shoulder capsule.'
        : 'Elbow angle relative to the torso is in a durable range.'
    return pack('Elbow tuck', 'Glenohumeral', result, issue, severity, {
      expected: 'Lats helping to set the press',
      compensation: 'Isolated anterior deltoid',
      injury: 'Pec-delt strain at the bottom of a flared press.',
    })
  },
  wristStack(j) {
    const wl = j.lw && j.le ? Math.abs(j.lw.x - j.le.x) : 0
    const wr = j.rw && j.re ? Math.abs(j.rw.x - j.re.x) : 0
    const offset = Math.max(wl, wr)
    const result = { score: clamp(100 - offset * 480), value: offset, status: offset > 0.08 ? 'poor' : 'good' }
    const severity = offset > 0.1 ? 'high' : offset > 0.06 ? 'medium' : 'low'
    const issue =
      offset > 0.06
        ? 'Wrists are broken backward. Force leaks at the joint and the elbow has to chase the load.'
        : 'Wrists are stacked over the forearm.'
    return pack('Wrist stack', 'Wrists', result, issue, severity, {
      expected: 'Forearm flexors as a rigid column',
      compensation: 'Elbows compensating',
      injury: 'Wrist extensor tendinopathy.',
    })
  },
  overheadStack(j) {
    const wrists = j.wristMid
    const hips = j.hips
    const offset = wrists && hips ? Math.abs(wrists.x - hips.x) : 0
    const result = { score: clamp(100 - offset * 500), value: offset }
    const severity = offset > 0.09 ? 'high' : offset > 0.05 ? 'medium' : 'low'
    const issue =
      offset > 0.05
        ? 'The load is not over the mid-foot. You are pressing in front of the body, which forces lumbar extension to finish the lockout.'
        : 'Overhead stack is clean — bar over mid-foot.'
    return pack('Overhead stack', 'Shoulders / spine', result, issue, severity, {
      expected: 'Delts + triceps with a locked core',
      compensation: 'Lumbar extensors finishing the lift',
      injury: 'Extension-based back pain and anterior shoulder stress.',
    })
  },
  raisePlane(j) {
    const sh = avg(j.shoulderL, j.shoulderR)
    const result = scoreRange(sh, 80, 25)
    let issue = 'Arms are in the scapular plane, traps quiet.'
    let severity = 'low'
    if (sh > 115) {
      issue = 'Arms have drifted too high or too far forward. Traps have stolen the raise from the lateral delts.'
      severity = 'medium'
      result.score = 60
    }
    return pack('Raise plane', 'Deltoids', result, issue, severity, {
      expected: 'Lateral / rear deltoid',
      compensation: 'Upper trapezius',
      injury: 'Subacromial irritation if the arm internally rotates at the top.',
    })
  },
  pullInitiation(j) {
    const elbow = avg(j.elbowL, j.elbowR)
    const result = scoreRange(elbow, 70, 40)
    let issue = 'The pull is starting from the lats, not a shrug or a kip.'
    let severity = 'low'
    if ((j.torso ?? 0) > 28) {
      issue = 'You are laying back or kipping to finish the pull. The biceps and lower back are covering for the lats.'
      severity = 'high'
      result.score = 48
    }
    return pack('Pull initiation', 'Lats', result, issue, severity, {
      expected: 'Latissimus dorsi then biceps',
      compensation: 'Biceps + lumbar extension',
      injury: 'Biceps tendon strain and swinging-related shoulder shear.',
    })
  },
  rowPath(j) {
    const elbow = avg(j.elbowL, j.elbowR)
    const result = scoreRange(elbow, 85, 30)
    let issue = 'The row is traveling toward the hip, not the ear.'
    let severity = 'low'
    if (elbow > 140) {
      issue = 'Elbow is flaring high. This becomes a rear-delt shrug instead of a lat row, and the torso is likely rotating.'
      severity = 'medium'
    }
    return pack('Row path', 'Lats / scapula', result, issue, severity, {
      expected: 'Lats + rhomboids',
      compensation: 'Upper trap and biceps',
      injury: 'Neck tension and lumbar rotation strain.',
    })
  },
  curlPath(j) {
    const elbow = avg(j.elbowL, j.elbowR)
    const torso = j.torso ?? 8
    const result = scoreRange(elbow, 70, 45)
    let issue = 'The arm is isolating cleanly.'
    let severity = 'low'
    if (torso > 18) {
      issue = 'The torso is swinging to finish the rep. Momentum is stealing the target muscle.'
      severity = 'medium'
      result.score = 55
    }
    return pack('Isolation path', 'Target muscle', result, issue, severity, {
      expected: 'Intended prime mover',
      compensation: 'Hips and spinal erectors',
      injury: 'Low-back tweak from cheat reps.',
    })
  },
  plankLine(j) {
    const hipY = j.hips?.y
    const shY = j.shoulders?.y
    const anY = j.ankleMid?.y
    let sag = 0
    if (hipY != null && shY != null && anY != null) {
      const expected = (shY + anY) / 2
      sag = hipY - expected
    }
    const result = { score: clamp(100 - Math.abs(sag) * 520), value: sag }
    let issue = 'The body is a straight line from shoulder to ankle.'
    let severity = 'low'
    if (sag > 0.04) {
      issue = 'Hips are sagging. The lumbar spine is hanging in extension and the anterior core is offline.'
      severity = 'high'
      result.score = 46
    } else if (sag < -0.04) {
      issue = 'Hips are piking. You are hiding in a hinge instead of owning a true plank.'
      severity = 'medium'
    }
    return pack('Plank line', 'Core / hips', result, issue, severity, {
      expected: 'Anterior core + glutes',
      compensation: 'Lumbar ligaments or hip flexors',
      injury: 'Extension-based back pain if the hips drop under fatigue.',
    })
  },
}

function ptFrom() {
  return null
}

function avg(a, b) {
  const vals = [a, b].filter((v) => v != null)
  if (!vals.length) return null
  return vals.reduce((s, v) => s + v, 0) / vals.length
}

function kneeValgus(j) {
  const hip = j.imgL && j.imgR ? mid(j.imgL, j.imgR) : j.hips
  const midX = hip?.x
  if (midX == null) return { valgus: 0, side: 'none', vL: 0, vR: 0 }

  const medial = (hipPt, kneePt, anklePt, flexed) => {
    if (!flexed || !hipPt || !kneePt || !anklePt) return 0
    const spanY = anklePt.y - hipPt.y
    if (Math.abs(spanY) < 0.04) return 0
    const t = (kneePt.y - hipPt.y) / spanY
    if (t < 0.12 || t > 0.95) return 0
    const expectedX = hipPt.x + t * (anklePt.x - hipPt.x)
    const hipSide = Math.sign(hipPt.x - midX) || 1
    return Math.max(0, (expectedX - kneePt.x) * hipSide)
  }

  const leftBent = (j.kneeL ?? 180) < 152
  const rightBent = (j.kneeR ?? 180) < 152
  const vL = medial(j.imgL || j.lh, j.imgLk || j.lk, j.imgLa || j.la, leftBent)
  const vR = medial(j.imgR || j.rh, j.imgRk || j.rk, j.imgRa || j.ra, rightBent)
  const valgus = Math.max(vL, vR)
  let side = 'none'
  if (vL > 0.045 && vR > 0.045) side = 'both'
  else if (vL >= vR && vL > 0.045) side = 'left'
  else if (vR > 0.045) side = 'right'
  return { valgus, side, vL, vR }
}

function heelLift(j) {
  if (!j.la || !j.ra) return 0
  const toeL = j.lk ? Math.max(0, j.la.y - j.lk.y) : 0
  const expected = 0.18
  return Math.max(0, expected - (j.la.y - (j.hips?.y ?? 0.5)) * -1) * 0 + Math.max(0, (j.lk?.x ?? 0) - (j.la?.x ?? 0) - 0.08)
}

function pack(title, region, result, issue, severity, muscle, _extra) {
  const status = result.status || (result.score >= 78 ? 'good' : result.score >= 55 ? 'fair' : 'poor')
  return {
    title,
    region,
    score: Math.round(result.score ?? 0),
    value: result.value,
    status,
    severity,
    issue,
    expectedMuscle: muscle.expected,
    compensation: muscle.compensation,
    injury: muscle.injury,
  }
}

export function analyzePose(landmarks, exercise, world) {
  const j = jointsFrom(landmarks, world)
  const checks = (exercise?.checks || ['symmetry', 'torsoBrace']).map((id) => CHECKS[id]?.(j)).filter(Boolean)
  const score = checks.length
    ? Math.round(checks.reduce((s, c) => s + c.score, 0) / checks.length)
    : 0
  const faults = checks.filter((c) => c.severity !== 'low').sort((a, b) => a.score - b.score)
  const muscles = estimateMuscles(exercise, checks, j)
  const injuryRisk = deriveInjury(checks, exercise)
  const cues = deriveCues(checks, exercise)
  const phase = inferPhase(exercise, j)
  const motion = describeMotion(j)
  return {
    score,
    grade: grade(score),
    phase,
    motion,
    joints: {
      knee: avg(j.kneeL, j.kneeR),
      hip: avg(j.hipL, j.hipR),
      elbow: avg(j.elbowL, j.elbowR),
      torso: j.torso,
    },
    checks,
    faults,
    muscles,
    injuryRisk,
    cues,
    timestamp: Date.now(),
    exerciseId: exercise?.id,
  }
}

function grade(score) {
  if (score >= 92) return 'A'
  if (score >= 84) return 'A-'
  if (score >= 78) return 'B+'
  if (score >= 70) return 'B'
  if (score >= 62) return 'C+'
  if (score >= 54) return 'C'
  return 'D'
}

function inferPhase(exercise, j) {
  const pattern = exercise?.pattern
  const knee = avg(j.kneeL, j.kneeR)
  const hip = avg(j.hipL, j.hipR)
  const elbow = avg(j.elbowL, j.elbowR)
  if (pattern === 'Squat' || pattern === 'Lunge') {
    if (knee > 150) return 'Setup / lockout'
    if (knee > 110) return 'Eccentric'
    if (knee > 85) return 'Bottom'
    return 'Deep bottom'
  }
  if (pattern === 'Hinge') {
    if (hip > 155) return 'Lockout'
    if (hip > 120) return 'Hinge'
    return 'Loaded stretch'
  }
  if (pattern === 'Horizontal Press' || pattern === 'Vertical Press') {
    if (elbow > 140) return 'Lockout'
    if (elbow > 95) return 'Mid-press'
    return 'Bottom'
  }
  if (pattern === 'Vertical Pull' || pattern === 'Horizontal Pull') {
    if (elbow < 70) return 'Peak contraction'
    return 'Pull'
  }
  if (pattern === 'Anti-extension' || pattern === 'Bridge') return 'Hold'
  return 'Working'
}

function describeMotion(j) {
  const knee = avg(j.kneeL, j.kneeR)
  const hip = avg(j.hipL, j.hipR)
  const kneeFlex = 180 - (knee ?? 180)
  const hipFlex = 180 - (hip ?? 180)
  const dir = j.torsoDir || 'upright'
  const bits = []
  if (kneeFlex > 22) bits.push('knees bending')
  if (dir === 'left') bits.push('side-bending left')
  else if (dir === 'right') bits.push('side-bending right')
  else if (dir === 'back') bits.push('arching back')
  else if (dir === 'forward' || hipFlex > 28) bits.push('folding forward')
  return bits.length ? bits.join(' · ') : 'Standing tall'
}

function estimateMuscles(exercise, checks, j) {
  const names = [...(exercise?.primary || []), ...(exercise?.secondary || [])].slice(0, 6)
  const fail = checks.filter((c) => c.score < 70)
  return names.map((name, i) => {
    const isPrimary = exercise.primary?.includes(name)
    let estimated = isPrimary ? 82 : 58
    const related = fail.find((c) =>
      (c.expectedMuscle || '').toLowerCase().includes(name.split(' ')[0].toLowerCase()) ||
      (c.compensation || '').toLowerCase().includes(name.split(' ')[0].toLowerCase())
    )
    if (related && (related.compensation || '').toLowerCase().includes(name.split(' ')[0].toLowerCase())) {
      estimated = Math.min(96, estimated + 18)
    }
    if (related && (related.expectedMuscle || '').toLowerCase().includes(name.split(' ')[0].toLowerCase())) {
      estimated = Math.max(28, estimated - 24)
    }
    if (name.includes('Glute') && (j.torso ?? 0) > 40) estimated -= 16
    if (name.includes('Core') || name.includes('Transverse') || name.includes('Rectus')) {
      const brace = checks.find((c) => c.title.includes('brace') || c.title.includes('Plank') || c.title.includes('Rib'))
      if (brace && brace.score < 70) estimated = 34
    }
    estimated = clamp(estimated + (i % 2 === 0 ? 2 : -2))
    const expected = isPrimary ? 85 : 55
    let status = 'on-target'
    if (estimated < expected - 15) status = 'underactive'
    if (estimated > expected + 15) status = 'overactive'
    return { name, expected, estimated: Math.round(estimated), status, isPrimary }
  })
}

function deriveInjury(checks, exercise) {
  return checks
    .filter((c) => c.severity !== 'low')
    .map((c) => ({
      region: c.region,
      risk: c.severity === 'high' ? 'Elevated' : 'Watch',
      note: c.injury,
      exercise: exercise?.name,
    }))
}

function deriveCues(checks, exercise) {
  const fromFaults = checks
    .filter((c) => c.severity !== 'low')
    .map((c) => c.issue)
  const base = exercise?.cues || []
  return [...fromFaults.slice(0, 3), ...base].slice(0, 5)
}

export const POSE_CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [24, 26],
  [25, 27], [26, 28], [27, 29], [28, 30], [27, 31], [28, 32],
  [15, 19], [16, 20],
]
