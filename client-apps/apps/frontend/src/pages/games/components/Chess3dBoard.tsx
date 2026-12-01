import {
  Animation,
  ArcRotateCamera,
  Color3,
  Color4,
  CubicEase,
  DirectionalLight,
  DynamicTexture,
  EasingFunction,
  Engine,
  FresnelParameters,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  PointerEventTypes,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
} from "@babylonjs/core"
import { Chess, type PieceSymbol, type Square } from "chess.js"
import { createEffect, onSettled } from "solid-js"

export type BoardTheme3d = "royal" | "classic" | "cyber"
export type CameraPreset3d = "perspective" | "top"

export interface Chess3dBoardProps {
  fen: string
  selectedSquare: Square | null
  possibleMoves: Square[]
  lastMove: { from: Square; to: Square } | null
  checkedKingSquare: Square | null
  cameraOrientation: "w" | "b"
  cameraPreset: CameraPreset3d
  theme: BoardTheme3d
  resetCameraTrigger: number
  onSquareClick: (square: Square) => void
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const
const RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const

interface ThemePalette {
  frameColor: Color3
  frameSpecular: Color3
  lightSquare: Color3
  darkSquare: Color3
  whitePiece: Color3
  whiteSpecular: Color3
  blackPiece: Color3
  blackSpecular: Color3
  blackRim: Color3
  blackRimCore: Color3
  selectedTint: Color3
  lastMoveTint: Color3
  checkTint: Color3
  labelColor: string
}

const THEME_PALETTES: Record<BoardTheme3d, ThemePalette> = {
  royal: {
    frameColor: new Color3(0.18, 0.2, 0.26),
    frameSpecular: new Color3(0.18, 0.16, 0.12),
    lightSquare: new Color3(0.92, 0.88, 0.8),
    darkSquare: new Color3(0.36, 0.48, 0.62),
    whitePiece: new Color3(0.95, 0.92, 0.85),
    whiteSpecular: new Color3(0.5, 0.48, 0.44),
    blackPiece: new Color3(0.24, 0.24, 0.28),
    blackSpecular: new Color3(0.9, 0.9, 0.92),
    blackRim: new Color3(0.46, 0.48, 0.54),
    blackRimCore: new Color3(0.05, 0.05, 0.07),
    selectedTint: new Color3(0.85, 0.75, 0.2),
    lastMoveTint: new Color3(0.55, 0.5, 0.16),
    checkTint: new Color3(0.85, 0.18, 0.2),
    labelColor: "#f3da8b",
  },
  classic: {
    frameColor: new Color3(0.24, 0.14, 0.08),
    frameSpecular: new Color3(0.14, 0.1, 0.07),
    lightSquare: new Color3(0.9, 0.8, 0.63),
    darkSquare: new Color3(0.46, 0.28, 0.16),
    whitePiece: new Color3(0.95, 0.88, 0.75),
    whiteSpecular: new Color3(0.52, 0.48, 0.42),
    blackPiece: new Color3(0.28, 0.19, 0.13),
    blackSpecular: new Color3(0.9, 0.86, 0.8),
    blackRim: new Color3(0.45, 0.32, 0.23),
    blackRimCore: new Color3(0.06, 0.04, 0.03),
    selectedTint: new Color3(0.75, 0.78, 0.22),
    lastMoveTint: new Color3(0.62, 0.56, 0.2),
    checkTint: new Color3(0.85, 0.15, 0.15),
    labelColor: "#f5e1c0",
  },
  cyber: {
    frameColor: new Color3(0.12, 0.16, 0.26),
    frameSpecular: new Color3(0.12, 0.35, 0.45),
    lightSquare: new Color3(0.8, 0.88, 0.96),
    darkSquare: new Color3(0.22, 0.32, 0.5),
    whitePiece: new Color3(0.88, 0.95, 1.0),
    whiteSpecular: new Color3(0.55, 0.75, 0.88),
    blackPiece: new Color3(0.22, 0.18, 0.36),
    blackSpecular: new Color3(0.84, 0.9, 1.0),
    blackRim: new Color3(0.35, 0.72, 0.9),
    blackRimCore: new Color3(0.06, 0.04, 0.12),
    selectedTint: new Color3(0.12, 0.9, 0.85),
    lastMoveTint: new Color3(0.45, 0.25, 0.85),
    checkTint: new Color3(0.95, 0.15, 0.35),
    labelColor: "#67e8f9",
  },
}

function squareToPosition(sq: Square): Vector3 {
  const fileIdx = FILES.indexOf(sq[0] as (typeof FILES)[number])
  const rankIdx = Number(sq[1]) - 1
  return new Vector3(fileIdx - 3.5, 0, rankIdx - 3.5)
}

function isDarkSquareCoord(sq: Square): boolean {
  const fileIdx = FILES.indexOf(sq[0] as (typeof FILES)[number])
  const rankIdx = Number(sq[1]) - 1
  return (fileIdx + rankIdx) % 2 === 0
}

function makeLatheProfile(points: [number, number][]): Vector3[] {
  return points.map(([r, y]) => new Vector3(r, y, 0))
}

function tagMeshSquare(
  mesh: Mesh,
  sq: Square,
  material: StandardMaterial,
  shadowGenerator: ShadowGenerator | null
) {
  mesh.material = material
  mesh.isPickable = true
  mesh.metadata = { square: sq }
  mesh.receiveShadows = false
  shadowGenerator?.addShadowCaster(mesh)
}

function buildPieceNode(
  type: PieceSymbol,
  color: "w" | "b",
  sq: Square,
  scene: Scene,
  material: StandardMaterial,
  shadowGenerator: ShadowGenerator | null
): TransformNode {
  const root = new TransformNode(
    `piece-${color}${type}-${sq}-${Math.random().toString(36).slice(2, 7)}`,
    scene
  )
  root.position = squareToPosition(sq)
  if (color === "b") {
    root.rotation.y = Math.PI
  }

  const meshes: Mesh[] = []

  if (type === "p") {
    const body = MeshBuilder.CreateLathe(
      "pawn-body",
      {
        shape: makeLatheProfile([
          [0, 0],
          [0.33, 0],
          [0.33, 0.07],
          [0.29, 0.11],
          [0.24, 0.18],
          [0.14, 0.48],
          [0.22, 0.54],
          [0.14, 0.6],
          [0, 0.6],
        ]),
        tessellation: 32,
      },
      scene
    )
    const head = MeshBuilder.CreateSphere("pawn-head", { diameter: 0.35, segments: 20 }, scene)
    head.position.y = 0.77
    meshes.push(body, head)
  } else if (type === "r") {
    const body = MeshBuilder.CreateLathe(
      "rook-body",
      {
        shape: makeLatheProfile([
          [0, 0],
          [0.36, 0],
          [0.36, 0.08],
          [0.31, 0.14],
          [0.23, 0.24],
          [0.19, 0.66],
          [0.28, 0.75],
          [0.28, 0.94],
          [0, 0.94],
        ]),
        tessellation: 32,
      },
      scene
    )
    meshes.push(body)
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2
      const battlement = MeshBuilder.CreateBox(
        `rook-crenel-${i}`,
        { width: 0.14, height: 0.14, depth: 0.12 },
        scene
      )
      battlement.position.set(Math.cos(angle) * 0.21, 1.0, Math.sin(angle) * 0.21)
      battlement.rotation.y = -angle
      meshes.push(battlement)
    }
  } else if (type === "n") {
    const base = MeshBuilder.CreateLathe(
      "knight-base",
      {
        shape: makeLatheProfile([
          [0, 0],
          [0.36, 0],
          [0.36, 0.08],
          [0.3, 0.14],
          [0.23, 0.28],
          [0, 0.28],
        ]),
        tessellation: 32,
      },
      scene
    )
    const neck = MeshBuilder.CreateBox(
      "knight-neck",
      { width: 0.24, height: 0.56, depth: 0.32 },
      scene
    )
    neck.position.set(0, 0.52, -0.02)
    neck.rotation.x = 0.22

    const head = MeshBuilder.CreateBox(
      "knight-head",
      { width: 0.22, height: 0.24, depth: 0.44 },
      scene
    )
    head.position.set(0, 0.84, 0.1)
    head.rotation.x = 0.32

    const mane = MeshBuilder.CreateBox(
      "knight-mane",
      { width: 0.1, height: 0.52, depth: 0.12 },
      scene
    )
    mane.position.set(0, 0.62, -0.18)
    mane.rotation.x = 0.22

    const earL = MeshBuilder.CreateCylinder(
      "knight-ear-l",
      { diameterTop: 0.01, diameterBottom: 0.08, height: 0.14, tessellation: 10 },
      scene
    )
    earL.position.set(-0.07, 1.0, -0.04)

    const earR = MeshBuilder.CreateCylinder(
      "knight-ear-r",
      { diameterTop: 0.01, diameterBottom: 0.08, height: 0.14, tessellation: 10 },
      scene
    )
    earR.position.set(0.07, 1.0, -0.04)

    meshes.push(base, neck, head, mane, earL, earR)
  } else if (type === "b") {
    const body = MeshBuilder.CreateLathe(
      "bishop-body",
      {
        shape: makeLatheProfile([
          [0, 0],
          [0.35, 0],
          [0.35, 0.08],
          [0.28, 0.15],
          [0.2, 0.26],
          [0.14, 0.66],
          [0.23, 0.72],
          [0.14, 0.78],
          [0, 0.78],
        ]),
        tessellation: 32,
      },
      scene
    )
    const mitre = MeshBuilder.CreateSphere(
      "bishop-mitre",
      { diameterX: 0.32, diameterY: 0.44, diameterZ: 0.32, segments: 20 },
      scene
    )
    mitre.position.y = 0.97
    const finial = MeshBuilder.CreateSphere("bishop-finial", { diameter: 0.11, segments: 14 }, scene)
    finial.position.y = 1.23
    meshes.push(body, mitre, finial)
  } else if (type === "q") {
    const body = MeshBuilder.CreateLathe(
      "queen-body",
      {
        shape: makeLatheProfile([
          [0, 0],
          [0.39, 0],
          [0.39, 0.09],
          [0.31, 0.17],
          [0.22, 0.28],
          [0.15, 0.82],
          [0.25, 0.9],
          [0.17, 0.96],
          [0.3, 1.16],
          [0.23, 1.18],
          [0, 1.14],
        ]),
        tessellation: 32,
      },
      scene
    )
    const dome = MeshBuilder.CreateSphere("queen-dome", { diameter: 0.3, segments: 20 }, scene)
    dome.position.y = 1.2
    const orb = MeshBuilder.CreateSphere("queen-orb", { diameter: 0.11, segments: 14 }, scene)
    orb.position.y = 1.38
    meshes.push(body, dome, orb)
  } else {
    const body = MeshBuilder.CreateLathe(
      "king-body",
      {
        shape: makeLatheProfile([
          [0, 0],
          [0.41, 0],
          [0.41, 0.1],
          [0.33, 0.18],
          [0.23, 0.3],
          [0.17, 0.9],
          [0.27, 0.98],
          [0.19, 1.05],
          [0.28, 1.24],
          [0, 1.24],
        ]),
        tessellation: 32,
      },
      scene
    )
    const crossV = MeshBuilder.CreateBox(
      "king-cross-v",
      { width: 0.08, height: 0.28, depth: 0.08 },
      scene
    )
    crossV.position.y = 1.38
    const crossH = MeshBuilder.CreateBox(
      "king-cross-h",
      { width: 0.22, height: 0.07, depth: 0.08 },
      scene
    )
    crossH.position.y = 1.42
    meshes.push(body, crossV, crossH)
  }

  for (const mesh of meshes) {
    mesh.parent = root
    tagMeshSquare(mesh, sq, material, shadowGenerator)
  }

  return root
}

function updatePieceNodeSquare(node: TransformNode, sq: Square) {
  for (const mesh of node.getChildMeshes()) {
    mesh.metadata = { square: sq }
  }
}

function animateNodePosition(node: TransformNode, targetPos: Vector3, scene: Scene) {
  const startPos = node.position.clone()
  const midPos = new Vector3(
    (startPos.x + targetPos.x) / 2,
    0.55,
    (startPos.z + targetPos.z) / 2
  )

  const anim = new Animation(
    "piece-move",
    "position",
    60,
    Animation.ANIMATIONTYPE_VECTOR3,
    Animation.ANIMATIONLOOPMODE_CONSTANT
  )
  anim.setKeys([
    { frame: 0, value: startPos },
    { frame: 7, value: midPos },
    { frame: 14, value: targetPos },
  ])
  const ease = new CubicEase()
  ease.setEasingMode(EasingFunction.EASINGMODE_EASEOUT)
  anim.setEasingFunction(ease)
  node.animations = [anim]
  scene.beginAnimation(node, 0, 14, false)
}

export function Chess3dBoard(props: Chess3dBoardProps) {
  let canvasEl!: HTMLCanvasElement

  let sceneRef: Scene | null = null
  let cameraRef: ArcRotateCamera | null = null
  let shadowGenRef: ShadowGenerator | null = null
  let frameMatRef: StandardMaterial | null = null
  let whitePieceMatRef: StandardMaterial | null = null
  let blackPieceMatRef: StandardMaterial | null = null
  let selectedMatRef: StandardMaterial | null = null
  let moveDotMatRef: StandardMaterial | null = null
  let captureRingMatRef: StandardMaterial | null = null

  const squareMeshes = new Map<Square, { mesh: Mesh; mat: StandardMaterial }>()
  const pieceNodes = new Map<
    Square,
    { key: string; node: TransformNode; type: PieceSymbol; color: "w" | "b" }
  >()
  const indicatorMeshes: Mesh[] = []
  const labelMeshes: { mesh: Mesh; text: string; tex: DynamicTexture }[] = []

  const getCameraTargets = (orientation: "w" | "b", preset: CameraPreset3d) => {
    const alpha = orientation === "w" ? -Math.PI / 2 : Math.PI / 2
    const beta = preset === "top" ? 0.24 : 0.92
    const radius = preset === "top" ? 13.4 : 12.2
    return { alpha, beta, radius }
  }

  const animateCameraTo = (
    orientation: "w" | "b",
    preset: CameraPreset3d,
    immediate = false
  ) => {
    const camera = cameraRef
    const scene = sceneRef
    if (!camera || !scene) return
    const { alpha, beta, radius } = getCameraTargets(orientation, preset)

    if (immediate) {
      camera.alpha = alpha
      camera.beta = beta
      camera.radius = radius
      return
    }

    const ease = new CubicEase()
    ease.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT)

    const makeAnim = (prop: string, from: number, to: number) => {
      const a = new Animation(
        `cam-${prop}`,
        prop,
        60,
        Animation.ANIMATIONTYPE_FLOAT,
        Animation.ANIMATIONLOOPMODE_CONSTANT
      )
      a.setKeys([
        { frame: 0, value: from },
        { frame: 24, value: to },
      ])
      a.setEasingFunction(ease)
      return a
    }

    let deltaAlpha = (alpha - camera.alpha) % (Math.PI * 2)
    if (deltaAlpha > Math.PI) deltaAlpha -= Math.PI * 2
    if (deltaAlpha < -Math.PI) deltaAlpha += Math.PI * 2
    const targetAlpha = camera.alpha + deltaAlpha

    camera.animations = [
      makeAnim("alpha", camera.alpha, targetAlpha),
      makeAnim("beta", camera.beta, beta),
      makeAnim("radius", camera.radius, radius),
    ]
    scene.beginAnimation(camera, 0, 24, false)
  }

  const syncTheme = (themeName: BoardTheme3d) => {
    const scene = sceneRef
    if (!scene) return
    const palette = THEME_PALETTES[themeName]
    // Transparent canvas so CSS radial studio vignette shows seamlessly behind the board
    scene.clearColor = new Color4(0, 0, 0, 0)

    if (frameMatRef) {
      frameMatRef.diffuseColor = palette.frameColor
      frameMatRef.specularColor = palette.frameSpecular
    }
    if (whitePieceMatRef) {
      whitePieceMatRef.diffuseColor = palette.whitePiece
      whitePieceMatRef.specularColor = palette.whiteSpecular
      whitePieceMatRef.emissiveColor = palette.whitePiece.scale(0.05)
    }
    if (blackPieceMatRef) {
      blackPieceMatRef.diffuseColor = palette.blackPiece
      blackPieceMatRef.specularColor = palette.blackSpecular
      blackPieceMatRef.emissiveColor = palette.blackPiece.scale(0.08)
      if (!blackPieceMatRef.emissiveFresnelParameters) {
        blackPieceMatRef.emissiveFresnelParameters = new FresnelParameters()
      }
      blackPieceMatRef.emissiveFresnelParameters.bias = 0.08
      blackPieceMatRef.emissiveFresnelParameters.power = 2.4
      blackPieceMatRef.emissiveFresnelParameters.leftColor = palette.blackRim
      blackPieceMatRef.emissiveFresnelParameters.rightColor = palette.blackRimCore
    }
    if (selectedMatRef) {
      selectedMatRef.diffuseColor = palette.whitePiece
      selectedMatRef.emissiveColor = palette.selectedTint.scale(0.35)
    }

    for (const item of labelMeshes) {
      const ctx = item.tex.getContext()
      ctx.clearRect(0, 0, 128, 128)
      item.tex.drawText(
        item.text,
        null,
        88,
        "bold 68px ui-monospace, monospace",
        palette.labelColor,
        "transparent",
        true
      )
    }
  }

  const syncTileHighlights = () => {
    const palette = THEME_PALETTES[props.theme]
    const selected = props.selectedSquare
    const last = props.lastMove
    const checked = props.checkedKingSquare

    for (const [sq, entry] of squareMeshes) {
      const baseColor = isDarkSquareCoord(sq)
        ? palette.darkSquare
        : palette.lightSquare
      entry.mat.diffuseColor = baseColor
      entry.mat.emissiveColor = Color3.Black()

      if (last && (last.from === sq || last.to === sq)) {
        entry.mat.diffuseColor = Color3.Lerp(baseColor, palette.lastMoveTint, 0.45)
        entry.mat.emissiveColor = palette.lastMoveTint.scale(0.18)
      }
      if (selected === sq) {
        entry.mat.diffuseColor = Color3.Lerp(baseColor, palette.selectedTint, 0.6)
        entry.mat.emissiveColor = palette.selectedTint.scale(0.3)
      }
      if (checked === sq) {
        entry.mat.diffuseColor = Color3.Lerp(baseColor, palette.checkTint, 0.65)
        entry.mat.emissiveColor = palette.checkTint.scale(0.42)
      }
    }
  }

  const syncIndicators = () => {
    const scene = sceneRef
    if (!scene || !moveDotMatRef || !captureRingMatRef) return

    while (indicatorMeshes.length > 0) {
      indicatorMeshes.pop()?.dispose()
    }

    const chess = new Chess(props.fen)
    for (const sq of props.possibleMoves) {
      const pos = squareToPosition(sq)
      const occupied = Boolean(chess.get(sq))

      const mesh = occupied
        ? MeshBuilder.CreateTorus(
            `capture-ind-${sq}`,
            { diameter: 0.84, thickness: 0.085, tessellation: 28 },
            scene
          )
        : MeshBuilder.CreateCylinder(
            `move-ind-${sq}`,
            { diameter: 0.3, height: 0.03, tessellation: 24 },
            scene
          )

      mesh.position.set(pos.x, 0.02, pos.z)
      mesh.material = occupied ? captureRingMatRef : moveDotMatRef
      mesh.isPickable = true
      mesh.metadata = { square: sq }
      indicatorMeshes.push(mesh)
    }
  }

  const syncPieces = () => {
    const scene = sceneRef
    if (!scene || !whitePieceMatRef || !blackPieceMatRef) return

    const chess = new Chess(props.fen)
    const desired = new Map<Square, { key: string; type: PieceSymbol; color: "w" | "b" }>()

    for (const r of RANKS) {
      for (const f of FILES) {
        const sq = `${f}${r}` as Square
        const piece = chess.get(sq)
        if (piece) {
          desired.set(sq, {
            key: `${piece.color}${piece.type}`,
            type: piece.type,
            color: piece.color,
          })
        }
      }
    }

    let animatedToSquare: Square | null = null
    const last = props.lastMove
    if (last && pieceNodes.has(last.from)) {
      const moving = pieceNodes.get(last.from)!
      const targetDesired = desired.get(last.to)
      if (targetDesired && targetDesired.key === moving.key && !desired.has(last.from)) {
        const captured = pieceNodes.get(last.to)
        if (captured) {
          captured.node.dispose()
          pieceNodes.delete(last.to)
        }
        pieceNodes.delete(last.from)
        updatePieceNodeSquare(moving.node, last.to)
        pieceNodes.set(last.to, moving)
        animateNodePosition(moving.node, squareToPosition(last.to), scene)
        animatedToSquare = last.to
      }
    }

    for (const [sq, existing] of pieceNodes) {
      const target = desired.get(sq)
      if (!target || target.key !== existing.key) {
        existing.node.dispose()
        pieceNodes.delete(sq)
      }
    }

    for (const [sq, target] of desired) {
      if (!pieceNodes.has(sq)) {
        const mat = target.color === "w" ? whitePieceMatRef : blackPieceMatRef
        const node = buildPieceNode(
          target.type,
          target.color,
          sq,
          scene,
          mat,
          shadowGenRef
        )
        pieceNodes.set(sq, {
          key: target.key,
          node,
          type: target.type,
          color: target.color,
        })
      }
    }

    for (const [sq, entry] of pieceNodes) {
      const isSelected = props.selectedSquare === sq
      const baseMat = entry.color === "w" ? whitePieceMatRef : blackPieceMatRef
      for (const mesh of entry.node.getChildMeshes()) {
        mesh.material = isSelected && selectedMatRef ? selectedMatRef : baseMat
      }
      if (sq !== animatedToSquare) {
        entry.node.position.y = isSelected ? 0.16 : 0
      }
    }
  }

  onSettled(() => {
    const engine = new Engine(canvasEl, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      antialias: true,
      alpha: true,
    })
    const scene = new Scene(engine)
    sceneRef = scene

    const initialTargets = getCameraTargets(props.cameraOrientation, props.cameraPreset)
    const camera = new ArcRotateCamera(
      "chess-camera",
      initialTargets.alpha,
      initialTargets.beta,
      initialTargets.radius,
      new Vector3(0, 0.25, 0),
      scene
    )
    camera.attachControl(canvasEl, true)
    camera.lowerBetaLimit = 0.2
    camera.upperBetaLimit = Math.PI / 2.12
    camera.lowerRadiusLimit = 7.5
    camera.upperRadiusLimit = 20
    camera.wheelPrecision = 30
    camera.panningSensibility = 0
    camera.inertia = 0.85
    cameraRef = camera

    // Studio 3-point lighting: soft diffuse + glossy piece specular, matte squares
    const hemi = new HemisphericLight("hemi-light", new Vector3(0, 1, 0), scene)
    hemi.intensity = 0.56
    hemi.diffuse = new Color3(0.98, 0.96, 0.93)
    hemi.groundColor = new Color3(0.38, 0.35, 0.32)
    hemi.specular = new Color3(0.18, 0.18, 0.18)

    const dirLight = new DirectionalLight(
      "dir-light",
      new Vector3(-0.35, -1.0, 0.35).normalize(),
      scene
    )
    dirLight.position = new Vector3(4, 11, -4)
    dirLight.intensity = 0.48
    dirLight.specular = new Color3(0.85, 0.83, 0.78)

    const rimLight = new DirectionalLight(
      "rim-light",
      new Vector3(0.45, -0.85, -0.45).normalize(),
      scene
    )
    rimLight.position = new Vector3(-5, 9, 5)
    rimLight.intensity = 0.32
    rimLight.specular = new Color3(0.65, 0.65, 0.68)

    const shadowGen = new ShadowGenerator(1024, dirLight)
    shadowGen.useBlurExponentialShadowMap = true
    shadowGen.blurKernel = 12
    shadowGenRef = shadowGen

    // Shared materials
    const frameMat = new StandardMaterial("frame-mat", scene)
    frameMat.specularPower = 24
    frameMatRef = frameMat

    const whiteMat = new StandardMaterial("white-piece-mat", scene)
    whiteMat.specularPower = 56
    whitePieceMatRef = whiteMat

    const blackMat = new StandardMaterial("black-piece-mat", scene)
    blackMat.specularPower = 72
    blackPieceMatRef = blackMat

    const selectedMat = new StandardMaterial("selected-piece-mat", scene)
    selectedMat.specularPower = 64
    selectedMatRef = selectedMat

    const moveDotMat = new StandardMaterial("move-dot-mat", scene)
    moveDotMat.diffuseColor = new Color3(0.08, 0.85, 0.55)
    moveDotMat.emissiveColor = new Color3(0.05, 0.55, 0.35)
    moveDotMat.alpha = 0.9
    moveDotMatRef = moveDotMat

    const captureRingMat = new StandardMaterial("capture-ring-mat", scene)
    captureRingMat.diffuseColor = new Color3(0.95, 0.25, 0.32)
    captureRingMat.emissiveColor = new Color3(0.65, 0.1, 0.15)
    captureRingMat.alpha = 0.92
    captureRingMatRef = captureRingMat

    // Board base & 4 rim edges
    const boardBase = MeshBuilder.CreateBox(
      "board-base",
      { width: 9.0, height: 0.16, depth: 9.0 },
      scene
    )
    boardBase.position.set(0, -0.2, 0)
    boardBase.material = frameMat
    boardBase.receiveShadows = true
    boardBase.isPickable = false

    const rimConfigs: { w: number; d: number; x: number; z: number }[] = [
      { w: 9.0, d: 0.5, x: 0, z: -4.25 },
      { w: 9.0, d: 0.5, x: 0, z: 4.25 },
      { w: 0.5, d: 8.0, x: -4.25, z: 0 },
      { w: 0.5, d: 8.0, x: 4.25, z: 0 },
    ]
    rimConfigs.forEach((cfg, idx) => {
      const rim = MeshBuilder.CreateBox(
        `board-rim-${idx}`,
        { width: cfg.w, height: 0.22, depth: cfg.d },
        scene
      )
      rim.position.set(cfg.x, -0.1, cfg.z)
      rim.material = frameMat
      rim.receiveShadows = true
      rim.isPickable = false
    })

    // Coordinate labels around rim
    const addCoordLabel = (text: string, x: number, z: number) => {
      const plane = MeshBuilder.CreatePlane(`coord-${text}-${x}-${z}`, { size: 0.34 }, scene)
      plane.position.set(x, 0.015, z)
      plane.rotation.x = Math.PI / 2
      plane.isPickable = false

      const tex = new DynamicTexture(`tex-${text}-${x}-${z}`, 128, scene, true)
      tex.hasAlpha = true
      const mat = new StandardMaterial(`mat-${text}-${x}-${z}`, scene)
      mat.diffuseTexture = tex
      mat.emissiveTexture = tex
      mat.opacityTexture = tex
      mat.disableLighting = true
      plane.material = mat
      labelMeshes.push({ mesh: plane, text, tex })
    }

    FILES.forEach((f, idx) => {
      const x = idx - 3.5
      addCoordLabel(f.toUpperCase(), x, -4.24)
      addCoordLabel(f.toUpperCase(), x, 4.24)
    })
    RANKS.forEach((r, idx) => {
      const z = idx - 3.5
      addCoordLabel(r, -4.24, z)
      addCoordLabel(r, 4.24, z)
    })

    // 64 individual matte tiles
    for (const r of RANKS) {
      for (const f of FILES) {
        const sq = `${f}${r}` as Square
        const pos = squareToPosition(sq)
        const tile = MeshBuilder.CreateBox(
          `tile-${sq}`,
          { width: 0.985, height: 0.14, depth: 0.985 },
          scene
        )
        tile.position.set(pos.x, -0.07, pos.z)
        const mat = new StandardMaterial(`tile-mat-${sq}`, scene)
        mat.specularColor = new Color3(0.04, 0.04, 0.04)
        mat.specularPower = 16
        tile.material = mat
        tile.receiveShadows = true
        tile.isPickable = true
        tile.metadata = { square: sq }
        squareMeshes.set(sq, { mesh: tile, mat })
      }
    }

    scene.onPointerObservable.add((pointerInfo) => {
      if (pointerInfo.type !== PointerEventTypes.POINTERTAP) return
      const pick = pointerInfo.pickInfo
      if (!pick?.hit || !pick.pickedMesh) return
      const sq = (pick.pickedMesh.metadata as { square?: Square } | null)?.square
      if (sq) {
        props.onSquareClick(sq)
      }
    })

    syncTheme(props.theme)
    syncPieces()
    syncTileHighlights()
    syncIndicators()

    engine.runRenderLoop(() => {
      scene.render()
    })

    const onResize = () => {
      engine.resize()
    }
    window.addEventListener("resize", onResize)

    const resizeObserver = new ResizeObserver(() => {
      engine.resize()
    })
    resizeObserver.observe(canvasEl)

    return () => {
      window.removeEventListener("resize", onResize)
      resizeObserver.disconnect()
      scene.dispose()
      engine.dispose()
      sceneRef = null
      cameraRef = null
      shadowGenRef = null
      squareMeshes.clear()
      pieceNodes.clear()
      indicatorMeshes.length = 0
      labelMeshes.length = 0
    }
  })

  createEffect(
    () => props.theme,
    (theme) => {
      syncTheme(theme)
      syncTileHighlights()
    }
  )

  createEffect(
    () => [props.fen, props.selectedSquare, props.lastMove] as const,
    () => {
      syncPieces()
    }
  )

  createEffect(
    () =>
      [
        props.fen,
        props.selectedSquare,
        props.lastMove,
        props.checkedKingSquare,
        props.theme,
      ] as const,
    () => {
      syncTileHighlights()
    }
  )

  createEffect(
    () => [props.fen, props.possibleMoves] as const,
    () => {
      syncIndicators()
    }
  )

  createEffect(
    () =>
      [
        props.cameraOrientation,
        props.cameraPreset,
        props.resetCameraTrigger,
      ] as const,
    ([orientation, preset]) => {
      animateCameraTo(orientation, preset)
    },
    { defer: true }
  )

  return (
    <canvas
      ref={(el) => {
        canvasEl = el
      }}
      class="h-full w-full touch-none outline-none block"
    />
  )
}
