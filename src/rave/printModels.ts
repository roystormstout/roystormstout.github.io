import * as THREE from 'three'
import type { Project } from '../projects'
import { stage } from './models/stage'
import { gamepad } from './models/gamepad'
import { billingCircuit } from './models/billingCircuit'
import { rover } from './models/rover'
import { film } from './models/film'
import { arena } from './models/arena'
import { doorway } from './models/doorway'
import { mahjong } from './models/mahjong'

const models = { xbox: gamepad, azure: billingCircuit, ironman: rover, paper: film, killstreak: arena, happyEnding: doorway, mahjong }

export function createPrint(id: Project['id'], inverted: boolean) {
  const parts = stage(inverted)
  const pose = models[id](parts)
  const camera = id === 'happyEnding'
    ? new THREE.PerspectiveCamera(2 * Math.atan(122 / 600) * 180 / Math.PI, 360 / 230, 1, 1200)
    : new THREE.OrthographicCamera(-180, 180, 115, -115, 1, 1200)
  camera.position.z = 600
  return { scene: parts.scene, camera, pose, dispose: parts.dispose }
}
