<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useId,
  watch,
} from 'vue';
import { filterAccessibleLabel } from '~/utils/filterAccessibleLabel';

type FilterOption = {
  key: string;
  value: string | number;
  label: string;
  count: number;
  selected?: boolean;
};

const props = withDefaults(
  defineProps<{
    allFilters: {
      label: string;
      url_alias: string;
      items: FilterOption[] | Record<string, FilterOption>;
    };
    lastInteractedFilterData?: {
      lastInteractedFilter?: string;
      isFilterDropdownOpen?: boolean;
    };
    isLoading?: boolean;
    language?: string;
  }>(),
  {
    lastInteractedFilterData: () => ({}),
    isLoading: false,
    language: 'da',
  },
);

const id = `dropdown-${useId()}`;
const emit = defineEmits(['dropdownValue']);
const root = ref<HTMLElement | null>(null);
const selector = ref<HTMLButtonElement | null>(null);
const visible = ref(false);
const filterLabel = computed(() => props.allFilters.label);
const accessibleLabel = computed(() =>
  filterAccessibleLabel(filterLabel.value, props.language),
);
const searchFilterOptionKeyword = ref('');
const allFilterOptions = computed(() => Object.values(props.allFilters.items));
const filteredOptions = computed(() =>
  allFilterOptions.value.filter((item) =>
    item.label
      .toLowerCase()
      .includes(searchFilterOptionKeyword.value.toLowerCase()),
  ),
);

const close = (restoreFocus = false) => {
  visible.value = false;
  if (restoreFocus) selector.value?.focus();
};

const toggleDropdown = () => {
  visible.value = !visible.value;
};

const focusFirstOption = async () => {
  visible.value = true;
  await nextTick();
  root.value?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus();
};

const select = (item: FilterOption, event: MouseEvent) => {
  if (props.isLoading) {
    event.preventDefault();
    return;
  }
  item.selected = !item.selected;
  emit('dropdownValue', {
    ...item,
    searchQueryUrlAlias: props.allFilters.url_alias,
    isDropdownOpen: true,
  });
};

const handlePointerOutside = (event: PointerEvent) => {
  if (event.target instanceof Node && !root.value?.contains(event.target))
    close();
};

const handleFocusOut = (event: FocusEvent) => {
  if (
    event.relatedTarget instanceof Node &&
    !root.value?.contains(event.relatedTarget)
  )
    close();
};

const handleEscape = (event: KeyboardEvent) => {
  if (!visible.value) return;
  event.preventDefault();
  event.stopPropagation();
  close(true);
};

watch(
  () => props.lastInteractedFilterData,
  (state) => {
    if (
      !state.isFilterDropdownOpen ||
      state.lastInteractedFilter !== props.allFilters.url_alias
    )
      close();
  },
);

// Facet responses can remove or disable the focused option. Keep focus in this filter.
watch(filteredOptions, async () => {
  const focused = document.activeElement;
  const wasInside =
    focused instanceof HTMLInputElement && root.value?.contains(focused);
  await nextTick();
  if (
    wasInside &&
    (!focused.isConnected || focused.disabled) &&
    (document.activeElement === document.body ||
      document.activeElement === focused)
  ) {
    selector.value?.focus();
  }
});

onMounted(() => document.addEventListener('pointerdown', handlePointerOutside));
onUnmounted(() =>
  document.removeEventListener('pointerdown', handlePointerOutside),
);
</script>

<template>
  <div
    ref="root"
    :id="id"
    class="dropdown"
    :class="{ 'dropdown--focus': visible }"
    @keydown.esc="handleEscape"
    @focusout="handleFocusOut"
  >
    <button
      ref="selector"
      type="button"
      class="dropdown__selector"
      :class="{ 'dropdown__selector--border': visible }"
      :data-filter-trigger="allFilters.url_alias"
      :aria-label="accessibleLabel"
      :aria-expanded="visible"
      :aria-controls="`${id}-options`"
      @click="toggleDropdown"
      @keydown.down.prevent="focusFirstOption"
    >
      <div class="dropdown__label">
        <span
          class="dropdown__title"
          :class="{ 'dropdown__title--focus': visible }"
          >{{ filterLabel }}</span
        >
        <div
          class="dropdown__arrow"
          :class="{ dropdown__arrow__rotate: visible }"
          aria-hidden="true"
        >
          <NuxtIcon name="chevron-down" filled />
        </div>
      </div>
    </button>

    <Transition name="slide-top-dropdown">
      <div
        v-show="visible"
        :id="`${id}-options`"
        class="dropdown__list dropdown__list__visible"
        :inert="!visible"
        :aria-busy="isLoading"
        @click.stop
      >
        <ul :class="{ 'dropdown__list--loading': isLoading }">
          <li
            class="dropdown__search-wrapper"
            v-if="allFilterOptions.length > 10"
          >
            <BaseInputFloatingLabel
              v-model="searchFilterOptionKeyword"
              type="text"
              :name="`${id}-search`"
              label="Søg"
              class="dropdown__search"
            />
          </li>
          <li
            class="dropdown__item"
            v-for="item in filteredOptions"
            :key="item.value"
          >
            <label
              class="dropdown__checkbox"
              :class="{
                'dropdown__checkbox--disabled':
                  item.count === 0 && !item.selected,
              }"
            >
              <input
                type="checkbox"
                :name="item.key"
                :id="`${id}-${item.key}`"
                @click="select(item, $event)"
                :checked="item.selected"
                :disabled="item.count === 0 && !item.selected"
                :aria-disabled="
                  isLoading || (item.count === 0 && !item.selected)
                "
              />
              <span
                class="dropdown__checkbox-label"
                :class="{
                  'dropdown__checkbox-label--disabled':
                    item.count === 0 && !item.selected,
                }"
              >
                {{ item.label }}
                <span class="dropdown__checkbox-count">({{ item.count }})</span>
              </span>
            </label>
          </li>
          <li class="dropdown__no-results" v-if="filteredOptions.length === 0">
            <p>Ingen resultater</p>
          </li>
        </ul>
      </div>
    </Transition>
  </div>
</template>

<style lang="postcss" scoped>
.dropdown {
  width: inherit;
  height: inherit;
  position: relative;

  &__title {
    text-align: left;

    &--focus {
      color: var(--color-primary);
    }
  }

  &__selector {
    width: inherit;
    cursor: pointer;
    position: relative;
    background: transparent;
    color: #444444;
    font-weight: 400;
    font-size: var(--font-size-paragraph-sm);
    border: var(--form-input-border);
    border-radius: 32px;
    transition: all 0.3s ease-in-out;
    z-index: 2;
    padding: 8px 0 8px 0;

    .dropdown--focus & {
      border: 1px solid var(--color-primary);
      box-shadow: 0 0 0 4px #297f781a;
    }

    &:focus {
      border: 1px solid var(--color-primary);
      box-shadow: 0 0 0 4px #297f781a;
      outline: none;
    }

    &:focus-visible {
      outline: -webkit-focus-ring-color auto 1px;
    }
  }

  &__label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    color: var(--color-gray-62);
    font-size: var(--font-size-paragraph-sm);
    /* widen the button size, so it fits longer filter labels */
    min-width: 300px;
  }

  &__checkbox-label {
    font-size: var(--font-size-paragraph-sm);
    line-height: 1.125;
    color: #212121;
    margin-left: 8px;
    word-break: break-word;
    hyphens: auto;

    &--disabled {
      color: #9b9b9b;
    }
  }

  &__checkbox-count {
    font-size: var(--font-size-paragraph-sm);
    line-height: 1.125;
    color: #9b9b9b;
  }

  &__arrow {
    width: fit-content;
    margin-left: 42px;
    transform: rotateZ(0deg) translateY(0);
    transition-timing-function: cubic-bezier(0.59, 1.39, 0.37, 1.01);
    transition-duration: 0.3s;
    font-size: 24px;

    &__rotate {
      transform: rotateZ(180deg) translateY(0);

      :deep(path) {
        transition: all 0.3s ease-in-out;
        stroke: var(--color-primary);
      }
    }
  }

  &__item {
    position: relative;
    z-index: 9;
  }

  &__list {
    position: absolute;
    z-index: 9;
    width: 100%;
    background: var(--color-white);
    box-shadow: 0 4px 30px 0 #0000001a;
    border-radius: 4px;
    margin-top: 5px;
    padding: 32px 24px;
    cursor: default;

    &__visible {
      visibility: visible;
      transition: all 0.15s ease;
      max-height: 600px;
      overflow: auto;
    }

    &__hidden {
      visibility: hidden;
      transition: all 0.15s ease;
    }

    &--loading {
      filter: blur(2px);

      /* disable clicking on items */
      pointer-events: none;
    }
  }

  &__no-results {
    font-weight: 400;

    p {
      padding: 0;
      margin: 0;
    }
  }

  &__search-wrapper {
    margin-bottom: 25px;
  }

  &__checkbox {
    display: flex;
    width: fit-content;
    color: var(--color-text);
    font-weight: 400;
    font-size: 16px;
    align-items: center;
    cursor: pointer;

    &:hover {
      opacity: 0.7;

      .dropdown__checkbox-label {
        color: var(--color-primary);
      }
    }

    &--disabled {
      cursor: not-allowed !important;
    }

    input {
      height: 20px;
      width: 20px;
      padding-right: 16px;
      border: 2px solid var(--color-gray-25);
      border-radius: 2px;
      position: relative;
      appearance: none;
      background-color: var(--color-white);
    }
  }

  input:checked {
    background-color: var(--color-primary);
    border: 2px solid var(--color-primary);
  }

  input:checked::after {
    content: '✓';
    color: var(--color-white);
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }

  ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
  }

  li {
    text-align: left;
    color: var(--color-gray-62);
    margin-top: 24px;

    &:first-child {
      margin-top: 0;
    }

    label {
      cursor: pointer;
    }
  }
}

/* restyling search input field */
:deep(.form-input-wrapper) {
  input {
    background-color: transparent;
    font-size: var(--font-size-paragraph-sm);

    &:focus {
      background-color: transparent;
    }
  }

  .form-label {
    transform: translateY(1px);
  }

  .form-input--floating-label.form-input--up ~ .form-label {
    background-color: var(--color-white);
  }

  .form-input--floating-label:focus ~ .form-label {
    background-color: var(--color-white);
  }
}
</style>
