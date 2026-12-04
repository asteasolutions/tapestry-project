import { omit, sample } from 'lodash-es'
import { ORIGIN, Point, Rectangle, scaleSize } from 'tapestry-core/src/lib/geometry'
import { TapestryDto } from 'tapestry-shared/src/data-transfer/resources/dtos/tapestry'
import {
  EditableTapestryViewModel,
  InteractionMode,
  CollectionImport,
  convertCommand,
  EDIT_VIEWPORT_LIMITS,
  EditorSidePaneType,
  EditorSidePaneDisplay,
} from '..'
import { StoreMutationCommand } from 'tapestry-core-client/src/lib/store/index'
import { EditableTapestryProps } from '../../../../model/data/utils'
import {
  DEFAULT_VIEWPORT_LIMITS,
  positionAtViewport,
} from 'tapestry-core-client/src/view-model/utils'
import { idMapToArray } from 'tapestry-core/src/utils'
import { COLLABORATOR_COLORS } from 'tapestry-core-client/src/theme'
import { PublicUserProfileDto } from 'tapestry-shared/src/data-transfer/resources/dtos/user'
import { AnnotationDto } from 'tapestry-shared/src/data-transfer/resources/dtos/annotation'
import * as baseCommands from 'tapestry-core-client/src/view-model/store-commands/tapestry'

export const addViewportObstruction = convertCommand(baseCommands.addViewportObstruction)
export const deselectAll = convertCommand(baseCommands.deselectAll)
export const removeViewportObstruction = convertCommand(baseCommands.removeViewportObstruction)
export const selectAll = convertCommand(baseCommands.selectAll)
export const selectGroups = convertCommand(baseCommands.selectGroups)
export const selectItem = convertCommand(baseCommands.selectItem)
export const selectItems = convertCommand(baseCommands.selectItems)
export const setInteractiveElement = convertCommand(baseCommands.setInteractiveElement)
export const setPointerInteraction = convertCommand(baseCommands.setPointerInteraction)
export const setPointerMode = convertCommand(baseCommands.setPointerMode)
export const setSearchTerm = convertCommand(baseCommands.setSearchTerm)
export const setSelectionRect = convertCommand(baseCommands.setSelectionRect)
export const setSnackbar = convertCommand(baseCommands.setSnackbar)
export const toggleGroupSelection = convertCommand(baseCommands.toggleGroupSelection)
export const toggleItemSelection = convertCommand(baseCommands.toggleItemSelection)
export const toggleOutline = convertCommand(baseCommands.toggleOutline)

export function updateTapestry(
  data: Partial<Pick<TapestryDto, EditableTapestryProps>>,
): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    Object.assign(model, omit(data, 'items', 'rels'))
  }
}

export function setViewAsStart(): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    const { viewport } = model
    model.startView = new Rectangle(
      positionAtViewport(viewport, ORIGIN),
      scaleSize(viewport.size, 1 / viewport.transform.scale),
    )
  }
}

export function setInteractionMode(
  mode: InteractionMode,
): StoreMutationCommand<EditableTapestryViewModel> {
  return (_, { store }) => {
    if (mode === store.get('interactionMode')) return

    store.dispatch(
      selectItem(null),
      (model) => {
        model.interactionMode = mode
        model.viewport = {
          ...model.viewport,
          ...(mode === 'edit' ? EDIT_VIEWPORT_LIMITS : DEFAULT_VIEWPORT_LIMITS),
        }
        model.disableOptimizations = mode === 'edit'
      },
      setSnackbar(`You are in ${mode === 'edit' ? 'Author' : 'Viewer'} mode`),
    )
  }
}

export function hideEditControls(toggle = true): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    model.hideEditControls = toggle
  }
}

export function setIsConfiguringPresentationOrder(
  isConfiguring: boolean,
): StoreMutationCommand<EditableTapestryViewModel> {
  return (model, { store }) => {
    if (isConfiguring) {
      model.presentationOrderState ??= {}
      store.dispatch(selectItems([]), setSidePane(null), hideEditControls())
    } else {
      model.presentationOrderState = null
      store.dispatch(hideEditControls(false))
    }
  }
}

export function setCollectionImports(
  collectionImports: CollectionImport[],
): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    model.collectionImports = collectionImports
  }
}

export function setLargeFiles(files: File[]): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    model.largeFiles = files
  }
}

export function addCollaborator(
  id: string,
  user: PublicUserProfileDto,
): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    const freeColors = COLLABORATOR_COLORS.filter(
      (color) =>
        !idMapToArray(model.collaborators).some((collabolator) => collabolator.color === color),
    )

    model.collaborators[id] = {
      id,
      userData: user,
      color: sample(freeColors.length > 0 ? freeColors : COLLABORATOR_COLORS)!,
    }
  }
}

export function updateCollaboratorCursor(
  id: string,
  position: Point,
): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    if (model.collaborators[id]) {
      model.collaborators[id].cursorPosition = position
    }
  }
}

export function removeCollaborator(id: string): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    delete model.collaborators[id]
  }
}

export function setPendingAnnotation(
  annotation: EditableTapestryViewModel['pendingAnnotation'],
): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    model.pendingAnnotation = annotation
  }
}

export function setItemAnnotations(
  itemId: string,
  annotations: AnnotationDto[],
): StoreMutationCommand<EditableTapestryViewModel> {
  return (model) => {
    const item = model.items[itemId]
    if (item) {
      item.annotations = annotations
    }
  }
}

export function setSidePane(
  sidePaneDisplay: EditorSidePaneDisplay,
  options?: baseCommands.SidePaneOptions,
): StoreMutationCommand<EditableTapestryViewModel>
export function setSidePane(
  sidePaneType: EditorSidePaneType | null,
  options?: baseCommands.SidePaneOptions,
): StoreMutationCommand<EditableTapestryViewModel>
export function setSidePane(
  sidePaneTypeOrDisplay: EditorSidePaneType | EditorSidePaneDisplay,
  { toggle = false }: baseCommands.SidePaneOptions = {},
): StoreMutationCommand<EditableTapestryViewModel> {
  const newSidePane =
    typeof sidePaneTypeOrDisplay === 'string'
      ? { type: sidePaneTypeOrDisplay }
      : sidePaneTypeOrDisplay

  return (model) => {
    model.displaySidePane =
      !newSidePane || (toggle && newSidePane.type === model.displaySidePane?.type)
        ? null
        : newSidePane
  }
}
