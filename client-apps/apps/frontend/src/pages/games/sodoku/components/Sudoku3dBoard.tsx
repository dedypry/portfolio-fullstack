import { createEffect, onSettled } from "solid-js"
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
  HemisphericLight,
  Mesh,
  MeshBuilder,
  PointerEventTypes,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Vector3,
} from "@babylonjs/core"
import type { SudokuCellCoord } from "../sudokuEngine.ts"

export type SudokuTheme = "royal" | "classic" | "cyber"
export type SudokuCameraPreset = "perspective" | "top"

export interface Sudoku3dBoardProps {
  grid: number[][]
  givens: boolean[][]
  notes: number[][][]
  selectedCell: SudokuCellCoord | null
  conflicts: Set<string>
  hintCell: SudokuCellCoord | null
  theme: SudokuTheme
  cameraPreset: SudokuCameraPreset
  resetCameraTrigger: number
  interactive: boolean
  onSelectCell: (coord: SudokuCellCoord) => void
}

interface ThemePalette {
  frame: Color3
  slab: Color3
  divider: Color3
  tileEven: Color3
  tileOdd: Color3
  tilePeerEven: Color3
  tilePeerOdd: Color3
  tileSameDigit: Color3
  tileSelected: Color3
  tileConflict: Color3
  tileHint: Color3
  capGivenBody: Color3
  capUserBody: Color3
  capConflictBody: Color3
  capGivenBg: string
  capGivenText: string
  capUserBg: string
  capUserText: string
  capConflictBg: string
  capConflictText: string
  noteColor: string
}

const SUDOKU_THEMES: Record<SudokuTheme, ThemePalette> = {
  royal: {
    frame: Color3.FromHexString("#1e293b"),
    slab: Color3.FromHexString("#0f172a"),
    divider: Color3.FromHexString("#38bdf8"),
    tileEven: Color3.FromHexString("#f1f5f9"),
    tileOdd: Color3.FromHexString("#dbeafe"),
    tilePeerEven: Color3.FromHexString("#cbd5e1"),
    tilePeerOdd: Color3.FromHexString("#bfdbfe"),
    tileSameDigit: Color3.FromHexString("#7dd3fc"),
    tileSelected: Color3.FromHexString("#38bdf8"),
    tileConflict: Color3.FromHexString("#fca5a5"),
    tileHint: Color3.FromHexString("#6ee7b7"),
    capGivenBody: Color3.FromHexString("#1e293b"),
    capUserBody: Color3.FromHexString("#0284c7"),
    capConflictBody: Color3.FromHexString("#dc2626"),
    capGivenBg: "#1e293b",
    capGivenText: "#f8fafc",
    capUserBg: "#e0f2fe",
    capUserText: "#0369a1",
    capConflictBg: "#fee2e2",
    capConflictText: "#b91c1c",
    noteColor: "#334155",
  },
  classic: {
    frame: Color3.FromHexString("#5c3a21"),
    slab: Color3.FromHexString("#3b2313"),
    divider: Color3.FromHexString("#b45309"),
    tileEven: Color3.FromHexString("#f5efe2"),
    tileOdd: Color3.FromHexString("#e8dcc5"),
    tilePeerEven: Color3.FromHexString("#dfd2ba"),
    tilePeerOdd: Color3.FromHexString("#d4c3a3"),
    tileSameDigit: Color3.FromHexString("#fcd34d"),
    tileSelected: Color3.FromHexString("#f59e0b"),
    tileConflict: Color3.FromHexString("#fca5a5"),
    tileHint: Color3.FromHexString("#6ee7b7"),
    capGivenBody: Color3.FromHexString("#3f2718"),
    capUserBody: Color3.FromHexString("#b45309"),
    capConflictBody: Color3.FromHexString("#b91c1c"),
    capGivenBg: "#3f2718",
    capGivenText: "#fef3c7",
    capUserBg: "#fffbeb",
    capUserText: "#92400e",
    capConflictBg: "#fee2e2",
    capConflictText: "#991b1b",
    noteColor: "#57534e",
  },
  cyber: {
    frame: Color3.FromHexString("#18182b"),
    slab: Color3.FromHexString("#090915"),
    divider: Color3.FromHexString("#a855f7"),
    tileEven: Color3.FromHexString("#312e59"),
    tileOdd: Color3.FromHexString("#252347"),
    tilePeerEven: Color3.FromHexString("#3f3b70"),
    tilePeerOdd: Color3.FromHexString("#33305e"),
    tileSameDigit: Color3.FromHexString("#0891b2"),
    tileSelected: Color3.FromHexString("#22d3ee"),
    tileConflict: Color3.FromHexString("#be123c"),
    tileHint: Color3.FromHexString("#10b981"),
    capGivenBody: Color3.FromHexString("#111124"),
    capUserBody: Color3.FromHexString("#7e22ce"),
    capConflictBody: Color3.FromHexString("#e11d48"),
    capGivenBg: "#161630",
    capGivenText: "#e2e8f0",
    capUserBg: "#1e1b4b",
    capUserText: "#67e8f9",
    capConflictBg: "#4c0519",
    capConflictText: "#fda4af",
    noteColor: "#cbd5e1",
  },
}

type CellKind = "given" | "user" | "conflict"

interface CellVisualNodes {
  tileMesh: Mesh
  tileMat: StandardMaterial
  capMesh: Mesh
  labelPlane: Mesh
  notePlane: Mesh
}

function cellToWorld(row: number, col: number): { x: number; z: number } {
  return { x: col - 4, z: 4 - row }
}

function drawKeycapFace(
  tex: DynamicTexture,
  digit: number,
  bgHex: string,
  textHex: string,
  kind: CellKind,
): void {
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D
  const size = 256

  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = bgHex
  ctx.fillRect(0, 0, size, size)

  // Subtle recessed border frame
  ctx.strokeStyle =
    kind === "given"
      ? "rgba(255,255,255,0.18)"
      : kind === "conflict"
        ? "rgba(220,38,38,0.55)"
        : "rgba(56,189,248,0.45)"
  ctx.lineWidth = 10
  ctx.strokeRect(12, 12, size - 24, size - 24)

  ctx.fillStyle = textHex
  ctx.font =
    kind === "given"
      ? "800 156px Inter, system-ui, sans-serif"
      : "700 156px Inter, system-ui, sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(String(digit), size / 2, size / 2 + 8)

  if (kind === "given") {
    ctx.fillStyle = "rgba(255,255,255,0.28)"
    ctx.fillRect(size / 2 - 26, size - 32, 52, 6)
  }

  tex.update()
}

function drawNotesFace(
  tex: DynamicTexture,
  notes: number[],
  colorHex: string,
): void {
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D
  const size = 256
  ctx.clearRect(0, 0, size, size)

  const noteSet = new Set(notes)
  ctx.fillStyle = colorHex
  ctx.font = "700 54px Inter, system-ui, sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"

  const step = size / 3
  for (let d = 1; d <= 9; d++) {
    if (!noteSet.has(d)) continue
    const idx = d - 1
    const r = Math.floor(idx / 3)
    const c = idx % 3
    ctx.fillText(String(d), c * step + step / 2, r * step + step / 2 + 3)
  }
  tex.update()
}

export function Sudoku3dBoard(props: Sudoku3dBoardProps) {
  let canvasRef: HTMLCanvasElement | undefined

  let sceneRef: Scene | undefined
  let cameraRef: ArcRotateCamera | undefined
  let shadowGenRef: ShadowGenerator | undefined

  let frameMatRef: StandardMaterial | undefined
  let slabMatRef: StandardMaterial | undefined
  let dividerMatRef: StandardMaterial | undefined
  let capBodyMats: Record<CellKind, StandardMaterial> | undefined

  const cellNodes: CellVisualNodes[][] = []
  const labelMatCache = new Map<
    string,
    { mat: StandardMaterial; tex: DynamicTexture }
  >()
  const noteMatCache = new Map<
    string,
    { mat: StandardMaterial; tex: DynamicTexture }
  >()
  const lastGridValues: number[][] = Array.from({ length: 9 }, () =>
    Array<number>(9).fill(0),
  )

  let latestProps = props
  createEffect(
    () => ({
      grid: props.grid,
      givens: props.givens,
      notes: props.notes,
      selectedCell: props.selectedCell,
      conflicts: props.conflicts,
      hintCell: props.hintCell,
      theme: props.theme,
      cameraPreset: props.cameraPreset,
      resetCameraTrigger: props.resetCameraTrigger,
      interactive: props.interactive,
      onSelectCell: props.onSelectCell,
    }),
    (next) => {
      latestProps = next
    },
  )

  const getLabelMaterial = (
    scene: Scene,
    theme: SudokuTheme,
    kind: CellKind,
    digit: number,
  ): StandardMaterial => {
    const key = `${theme}_${kind}_${digit}`
    const cached = labelMatCache.get(key)
    if (cached) return cached.mat

    const palette = SUDOKU_THEMES[theme]
    const tex = new DynamicTexture(`lbl_tex_${key}`, 256, scene, true)
    tex.anisotropicFilteringLevel = 4
    const bg =
      kind === "given"
        ? palette.capGivenBg
        : kind === "conflict"
          ? palette.capConflictBg
          : palette.capUserBg
    const fg =
      kind === "given"
        ? palette.capGivenText
        : kind === "conflict"
          ? palette.capConflictText
          : palette.capUserText

    drawKeycapFace(tex, digit, bg, fg, kind)

    const mat = new StandardMaterial(`lbl_mat_${key}`, scene)
    mat.diffuseTexture = tex
    mat.specularColor = new Color3(0.05, 0.05, 0.05)
    mat.emissiveColor = new Color3(0.18, 0.18, 0.18)
    labelMatCache.set(key, { mat, tex })
    return mat
  }

  const getNoteMaterial = (
    scene: Scene,
    theme: SudokuTheme,
    notes: number[],
  ): StandardMaterial => {
    const sorted = [...notes].sort((a, b) => a - b)
    const key = `${theme}_${sorted.join("")}`
    const cached = noteMatCache.get(key)
    if (cached) return cached.mat

    const palette = SUDOKU_THEMES[theme]
    const tex = new DynamicTexture(`note_tex_${key}`, 256, scene, true)
    tex.hasAlpha = true
    drawNotesFace(tex, sorted, palette.noteColor)

    const mat = new StandardMaterial(`note_mat_${key}`, scene)
    mat.diffuseTexture = tex
    mat.useAlphaFromDiffuseTexture = true
    mat.specularColor = Color3.Black()
    mat.emissiveColor = new Color3(0.12, 0.12, 0.12)
    noteMatCache.set(key, { mat, tex })
    return mat
  }

  const animateCameraToPreset = (preset: SudokuCameraPreset) => {
    const cam = cameraRef
    const scene = sceneRef
    if (!cam || !scene) return

    const targetAlpha = -Math.PI / 2
    const targetBeta = preset === "top" ? 0.08 : 0.62
    const targetRadius = preset === "top" ? 14.0 : 14.6

    const ease = new CubicEase()
    ease.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT)

    Animation.CreateAndStartAnimation(
      "sudokuCamAlpha",
      cam,
      "alpha",
      60,
      24,
      cam.alpha,
      targetAlpha,
      Animation.ANIMATIONLOOPMODE_CONSTANT,
      ease,
    )
    Animation.CreateAndStartAnimation(
      "sudokuCamBeta",
      cam,
      "beta",
      60,
      24,
      cam.beta,
      targetBeta,
      Animation.ANIMATIONLOOPMODE_CONSTANT,
      ease,
    )
    Animation.CreateAndStartAnimation(
      "sudokuCamRadius",
      cam,
      "radius",
      60,
      24,
      cam.radius,
      targetRadius,
      Animation.ANIMATIONLOOPMODE_CONSTANT,
      ease,
    )
  }

  const applyThemeColors = (theme: SudokuTheme) => {
    const palette = SUDOKU_THEMES[theme]
    if (frameMatRef) frameMatRef.diffuseColor = palette.frame
    if (slabMatRef) slabMatRef.diffuseColor = palette.slab
    if (dividerMatRef) {
      dividerMatRef.diffuseColor = palette.divider
      dividerMatRef.emissiveColor = palette.divider.scale(0.15)
    }
    if (capBodyMats) {
      capBodyMats.given.diffuseColor = palette.capGivenBody
      capBodyMats.user.diffuseColor = palette.capUserBody
      capBodyMats.conflict.diffuseColor = palette.capConflictBody
    }
  }

  const syncBoardVisuals = () => {
    const scene = sceneRef
    const sg = shadowGenRef
    if (!scene || cellNodes.length !== 9 || !capBodyMats) return

    const current = latestProps
    const palette = SUDOKU_THEMES[current.theme]
    const sel = current.selectedCell
    const selectedDigit =
      sel && current.grid[sel.row]?.[sel.col]
        ? current.grid[sel.row]![sel.col]!
        : 0

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const node = cellNodes[r]?.[c]
        if (!node) continue

        const val = current.grid[r]?.[c] ?? 0
        const isGiven = current.givens[r]?.[c] ?? false
        const cellKey = `${r}-${c}`
        const isConflict = current.conflicts.has(cellKey)
        const isSelected = sel?.row === r && sel?.col === c
        const isHint =
          current.hintCell?.row === r && current.hintCell?.col === c
        const isPeer =
          sel !== null &&
          !isSelected &&
          (sel.row === r ||
            sel.col === c ||
            (Math.floor(sel.row / 3) === Math.floor(r / 3) &&
              Math.floor(sel.col / 3) === Math.floor(c / 3)))
        const isSameDigit =
          selectedDigit !== 0 && val === selectedDigit && !isSelected

        const isEvenBox =
          (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 0

        // Update tile base color
        let tileColor = isEvenBox ? palette.tileEven : palette.tileOdd
        let emissive = Color3.Black()

        if (isSelected) {
          tileColor = palette.tileSelected
          emissive = palette.tileSelected.scale(0.28)
        } else if (isHint) {
          tileColor = palette.tileHint
          emissive = palette.tileHint.scale(0.32)
        } else if (isConflict) {
          tileColor = palette.tileConflict
          emissive = palette.tileConflict.scale(0.18)
        } else if (isSameDigit) {
          tileColor = palette.tileSameDigit
          emissive = palette.tileSameDigit.scale(0.18)
        } else if (isPeer) {
          tileColor = isEvenBox ? palette.tilePeerEven : palette.tilePeerOdd
        }

        node.tileMat.diffuseColor = tileColor
        node.tileMat.emissiveColor = emissive

        // Update 3D keycap + label
        const prevVal = lastGridValues[r]![c]!
        if (val > 0) {
          const kind: CellKind = isConflict
            ? "conflict"
            : isGiven
              ? "given"
              : "user"

          node.capMesh.isVisible = true
          node.labelPlane.isVisible = true
          node.notePlane.isVisible = false

          node.capMesh.material = capBodyMats[kind]
          node.labelPlane.material = getLabelMaterial(
            scene,
            current.theme,
            kind,
            val,
          )

          if (sg && !isGiven) {
            sg.addShadowCaster(node.capMesh, false)
          }

          // Pop-in animation on newly entered digit
          if (val !== prevVal && !isGiven) {
            Animation.CreateAndStartAnimation(
              `pop_${r}_${c}`,
              node.capMesh,
              "scaling.y",
              60,
              10,
              0.2,
              1,
              Animation.ANIMATIONLOOPMODE_CONSTANT,
            )
          } else {
            node.capMesh.scaling.y = 1
          }
        } else {
          node.capMesh.isVisible = false
          node.labelPlane.isVisible = false

          const cellNotes = current.notes[r]?.[c] ?? []
          if (cellNotes.length > 0) {
            node.notePlane.isVisible = true
            node.notePlane.material = getNoteMaterial(
              scene,
              current.theme,
              cellNotes,
            )
          } else {
            node.notePlane.isVisible = false
          }
        }

        lastGridValues[r]![c] = val
      }
    }
  }

  onSettled(() => {
    const canvas = canvasRef
    if (!canvas) return

    const engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      alpha: true,
    })
    const scene = new Scene(engine)
    scene.clearColor = new Color4(0, 0, 0, 0)
    sceneRef = scene

    const camera = new ArcRotateCamera(
      "sudokuCam",
      -Math.PI / 2,
      props.cameraPreset === "top" ? 0.08 : 0.62,
      props.cameraPreset === "top" ? 14.0 : 14.6,
      new Vector3(0, 0, 0),
      scene,
    )
    camera.attachControl(canvas, true)
    camera.lowerRadiusLimit = 8.5
    camera.upperRadiusLimit = 22
    camera.lowerBetaLimit = 0.05
    camera.upperBetaLimit = 1.18
    camera.wheelPrecision = 30
    camera.panningSensibility = 0
    cameraRef = camera

    const hemi = new HemisphericLight(
      "sudokuHemi",
      new Vector3(0, 1, 0),
      scene,
    )
    hemi.intensity = 0.92
    hemi.diffuse = new Color3(1, 0.99, 0.97)
    hemi.groundColor = new Color3(0.36, 0.38, 0.44)

    const dirLight = new DirectionalLight(
      "sudokuDir",
      new Vector3(-0.32, -1, 0.24),
      scene,
    )
    dirLight.position = new Vector3(4.5, 13, -3.5)
    dirLight.intensity = 0.72
    dirLight.diffuse = new Color3(1, 0.98, 0.94)

    const sg = new ShadowGenerator(1024, dirLight)
    sg.useBlurExponentialShadowMap = true
    sg.blurKernel = 12
    shadowGenRef = sg

    // Shared structural materials
    const frameMat = new StandardMaterial("sudokuFrameMat", scene)
    frameMat.specularColor = new Color3(0.08, 0.08, 0.08)
    frameMatRef = frameMat

    const slabMat = new StandardMaterial("sudokuSlabMat", scene)
    slabMat.specularColor = new Color3(0.03, 0.03, 0.03)
    slabMatRef = slabMat

    const dividerMat = new StandardMaterial("sudokuDividerMat", scene)
    dividerMat.specularColor = new Color3(0.15, 0.15, 0.15)
    dividerMatRef = dividerMat

    const givenBodyMat = new StandardMaterial("capGivenBodyMat", scene)
    givenBodyMat.specularColor = new Color3(0.14, 0.14, 0.14)
    const userBodyMat = new StandardMaterial("capUserBodyMat", scene)
    userBodyMat.specularColor = new Color3(0.18, 0.18, 0.18)
    const conflictBodyMat = new StandardMaterial("capConflictBodyMat", scene)
    conflictBodyMat.specularColor = new Color3(0.18, 0.18, 0.18)

    capBodyMats = {
      given: givenBodyMat,
      user: userBodyMat,
      conflict: conflictBodyMat,
    }

    // Under-board solid slab
    const slab = MeshBuilder.CreateBox(
      "boardSlab",
      { width: 9.4, height: 0.16, depth: 9.4 },
      scene,
    )
    slab.position.y = -0.1
    slab.material = slabMat
    slab.isPickable = false

    // Perimeter rim bars
    const frameBars = [
      { name: "frameTop", w: 9.8, d: 0.35, x: 0, z: 4.725 },
      { name: "frameBottom", w: 9.8, d: 0.35, x: 0, z: -4.725 },
      { name: "frameLeft", w: 0.35, d: 9.1, x: -4.725, z: 0 },
      { name: "frameRight", w: 0.35, d: 9.1, x: 4.725, z: 0 },
    ]
    for (const bar of frameBars) {
      const m = MeshBuilder.CreateBox(
        bar.name,
        { width: bar.w, height: 0.28, depth: bar.d },
        scene,
      )
      m.position.set(bar.x, 0.04, bar.z)
      m.material = frameMat
      m.receiveShadows = true
      m.isPickable = false
    }

    // 4 raised 3x3 region divider bars
    const dividers = [
      { name: "divH1", w: 9.08, d: 0.08, x: 0, z: 1.5 },
      { name: "divH2", w: 9.08, d: 0.08, x: 0, z: -1.5 },
      { name: "divV1", w: 0.08, d: 9.08, x: -1.5, z: 0 },
      { name: "divV2", w: 0.08, d: 9.08, x: 1.5, z: 0 },
    ]
    for (const div of dividers) {
      const m = MeshBuilder.CreateBox(
        div.name,
        { width: div.w, height: 0.14, depth: div.d },
        scene,
      )
      m.position.set(div.x, 0.06, div.z)
      m.material = dividerMat
      m.isPickable = false
    }

    // 81 interactive Sudoku cells
    for (let r = 0; r < 9; r++) {
      const rowNodes: CellVisualNodes[] = []
      for (let c = 0; c < 9; c++) {
        const { x, z } = cellToWorld(r, c)
        const meta: SudokuCellCoord = { row: r, col: c }

        const tileMesh = MeshBuilder.CreateBox(
          `tile_${r}_${c}`,
          { width: 0.92, height: 0.08, depth: 0.92 },
          scene,
        )
        tileMesh.position.set(x, 0, z)
        tileMesh.receiveShadows = true
        tileMesh.metadata = meta

        const tileMat = new StandardMaterial(`tileMat_${r}_${c}`, scene)
        tileMat.specularColor = new Color3(0.04, 0.04, 0.04)
        tileMesh.material = tileMat

        const capMesh = MeshBuilder.CreateBox(
          `cap_${r}_${c}`,
          { width: 0.78, height: 0.18, depth: 0.78 },
          scene,
        )
        capMesh.position.set(x, 0.13, z)
        capMesh.receiveShadows = false
        capMesh.isVisible = false
        capMesh.metadata = meta
        sg.addShadowCaster(capMesh, false)

        const labelPlane = MeshBuilder.CreatePlane(
          `label_${r}_${c}`,
          { size: 0.72 },
          scene,
        )
        labelPlane.rotation.x = Math.PI / 2
        labelPlane.position.set(x, 0.225, z)
        labelPlane.isVisible = false
        labelPlane.metadata = meta

        const notePlane = MeshBuilder.CreatePlane(
          `note_${r}_${c}`,
          { size: 0.84 },
          scene,
        )
        notePlane.rotation.x = Math.PI / 2
        notePlane.position.set(x, 0.045, z)
        notePlane.isVisible = false
        notePlane.metadata = meta

        rowNodes.push({
          tileMesh,
          tileMat,
          capMesh,
          labelPlane,
          notePlane,
        })
      }
      cellNodes.push(rowNodes)
    }

    applyThemeColors(props.theme)
    syncBoardVisuals()

    scene.onPointerObservable.add((pointerInfo) => {
      if (pointerInfo.type !== PointerEventTypes.POINTERTAP) return
      if (!latestProps.interactive) return
      const picked = pointerInfo.pickInfo?.pickedMesh
      const meta = picked?.metadata as SudokuCellCoord | undefined
      if (
        meta &&
        typeof meta.row === "number" &&
        typeof meta.col === "number"
      ) {
        latestProps.onSelectCell({ row: meta.row, col: meta.col })
      }
    })

    engine.runRenderLoop(() => {
      scene.render()
    })

    const onResize = () => engine.resize()
    window.addEventListener("resize", onResize)

    return () => {
      window.removeEventListener("resize", onResize)
      for (const entry of labelMatCache.values()) {
        entry.tex.dispose()
        entry.mat.dispose()
      }
      labelMatCache.clear()
      for (const entry of noteMatCache.values()) {
        entry.tex.dispose()
        entry.mat.dispose()
      }
      noteMatCache.clear()
      scene.dispose()
      engine.dispose()
    }
  })

  createEffect(
    () => props.theme,
    (theme) => {
      applyThemeColors(theme)
      syncBoardVisuals()
    },
    { defer: true },
  )

  createEffect(
    () => ({
      grid: props.grid,
      givens: props.givens,
      notes: props.notes,
      selectedCell: props.selectedCell,
      conflicts: props.conflicts,
      hintCell: props.hintCell,
    }),
    () => {
      syncBoardVisuals()
    },
    { defer: true },
  )

  createEffect(
    () => props.cameraPreset,
    (preset) => {
      animateCameraToPreset(preset)
    },
    { defer: true },
  )

  createEffect(
    () => props.resetCameraTrigger,
    () => {
      animateCameraToPreset(props.cameraPreset)
    },
    { defer: true },
  )

  return (
    <div
      class="relative h-full w-full overflow-hidden rounded-xl"
      style={{
        background:
          "radial-gradient(ellipse at 50% 52%, #58585e 0%, #323237 54%, #141417 100%)",
      }}
    >
      <canvas
        ref={canvasRef}
        class="block h-full w-full touch-none outline-none"
      />
    </div>
  )
}
