<script setup lang="ts">
// @ts-nocheck
import { useId } from 'vue';
import { createPopper } from '@popperjs/core';
import { da } from 'date-fns/locale/da';
import { enGB } from 'date-fns/locale/en-GB';
import { filterAccessibleLabel } from '~/utils/filterAccessibleLabel';

const id = `datepicker-${useId()}`;

const props = defineProps({
  startAndEndDates: {
    type: Object,
    default: null,
  },
  language: {
    type: String,
    default: 'da',
  },
  closeOnUpdate: {
    type: Boolean,
    default: false,
  },
  filterName: {
    type: String,
    default: 'Kalender',
  },
});

const root = ref<HTMLElement | null>(null);
const selector = ref<HTMLButtonElement | null>(null);
const accessibleLabel = computed(() =>
  filterAccessibleLabel(props.filterName, props.language),
);
const locale = computed(() =>
  props.language.toLowerCase().startsWith('da') ? da : enGB,
);
const datepicker = ref();
const date = ref();
let popperInstance = null;

const emit = defineEmits(['datepickerValue']);

const handleDateChange = (newDate: (Date | null)[] | null) => {
  if (
    !Array.isArray(newDate) ||
    newDate.length !== 2 ||
    newDate.some((value) => !value)
  ) {
    return;
  }

  emit('datepickerValue', newDate);
  closeDatepicker(root.value?.contains(document.activeElement));
};

const showDatepicker = ref(false);
const closeDatepicker = (restoreFocus = false) => {
  showDatepicker.value = false;
  destroyPopper();
  if (restoreFocus) selector.value?.focus();
};

const handleEscape = (event: KeyboardEvent) => {
  if (!showDatepicker.value) return;
  event.preventDefault();
  event.stopPropagation();
  closeDatepicker(true);
};

const handleFocusOut = (event: FocusEvent) => {
  if (
    event.relatedTarget instanceof Node &&
    !root.value?.contains(event.relatedTarget)
  )
    closeDatepicker();
};

const focusCalendar = async () => {
  if (!showDatepicker.value) toggleDatepicker();
  await nextTick();
  datepicker.value?.$el
    .querySelector('[tabindex="0"], button:not(:disabled)')
    ?.focus();
};

const toggleDatepicker = () => {
  showDatepicker.value = !showDatepicker.value;

  if (showDatepicker.value) {
    nextTick(() => {
      initPopper();
    });
  } else {
    destroyPopper();
  }
};

const initPopper = () => {
  const triggerEl = selector.value;
  const datePickerEl = datepicker.value?.$el;

  if (triggerEl && datePickerEl) {
    popperInstance = createPopper(triggerEl, datePickerEl, {
      placement: 'bottom',
      modifiers: [
        {
          name: 'offset',
          options: {
            offset: [0, 8],
          },
        },
        {
          name: 'preventOverflow',
          options: {
            boundary: 'viewport',
          },
        },
        {
          name: 'flip',
          options: {
            fallbackPlacements: ['bottom-start'],
          },
        },
      ],
    });
  } else {
    console.warn('Popper.js: Unable to initialize due to missing elements');
  }
};

const destroyPopper = () => {
  if (popperInstance) {
    popperInstance.destroy();
    popperInstance = null;
  }
};

const setDate = (dates: object) => {
  if (dates) {
    const startISO = convertToISO(dates.startDate);
    const endISO = convertToISO(dates.endDate);

    date.value = [startISO, endISO];
  } else {
    date.value = null;
  }
};

const convertToISO = (dateString) => {
  const [day, month, year] = dateString.split('.');
  const date = new Date(`${year}-${month}-${day}T00:00:00Z`);

  return date.toISOString();
};

const handleClickOutside = (event: PointerEvent) => {
  if (event.target instanceof Node && !root.value?.contains(event.target))
    closeDatepicker();
};

watch(
  () => props.startAndEndDates,
  (dates) => {
    setDate(dates?.startDate && dates?.endDate ? dates : null);
  },
  { immediate: true, deep: true },
);

watch(
  () => props.closeOnUpdate,
  (close) => {
    if (close) closeDatepicker(root.value?.contains(document.activeElement));
  },
);

onMounted(() => document.addEventListener('pointerdown', handleClickOutside));

onUnmounted(() => {
  document.removeEventListener('pointerdown', handleClickOutside);
  destroyPopper();
});
</script>

<template>
  <div
    ref="root"
    class="datepicker"
    :id="id"
    @keydown.esc.capture="handleEscape"
    @focusout="handleFocusOut"
  >
    <button
      ref="selector"
      type="button"
      data-filter-trigger="period"
      :aria-label="accessibleLabel"
      :aria-expanded="showDatepicker"
      :aria-controls="showDatepicker ? `${id}-calendar` : undefined"
      @keydown.down.prevent="focusCalendar"
      class="datepicker__trigger"
      :class="{ 'datepicker__trigger--active': showDatepicker }"
      @click="toggleDatepicker()"
    >
      <NuxtIcon
        class="datepicker__icon"
        :class="{ 'datepicker__icon--active': showDatepicker }"
        name="calendar"
        aria-hidden="true"
        filled
      />
      <span>{{ filterName }}</span>
    </button>

    <div v-if="showDatepicker" :id="`${id}-calendar`">
      <VueDatePicker
        class="datepicker__component"
        ref="datepicker"
        v-model="date"
        :locale="locale"
        :time-config="{ enableTimePicker: false }"
        :formats="{ month: 'MMMM' }"
        :range="{ partialRange: false }"
        auto-apply
        timezone="UTC"
        inline
        multi-calendars
        :week-numbers="{ type: 'iso' }"
        hide-offset-dates
        @update:model-value="handleDateChange"
      ></VueDatePicker>
    </div>
  </div>
</template>

<style lang="postcss" scoped>
.datepicker {
  width: inherit;
  min-width: 313px;

  &__icon {
    margin-right: 8px;
    font-size: 20px;

    :deep(path) {
      stroke: var(--color-black);
    }

    &--active {
      :deep(path) {
        stroke: var(--color-primary);
      }
    }
  }

  &__trigger {
    display: flex;
    align-items: center;
    text-align: left;
    width: 100%;
    min-width: 313px;
    height: 55px;

    border: var(--form-input-border);
    border-radius: 32px;
    background: none;
    line-height: 18px;
    color: var(--color-gray-62);
    font-weight: 400;
    font-size: var(--font-size-paragraph-sm);
    cursor: pointer;
    z-index: 2;
    padding: 18px 32px;

    &--active {
      border: 1px solid var(--color-primary);
      box-shadow: 0 0 0 4px #297f781a;
      z-index: 9;
      max-width: 166px;

      @media (max-width: 991px) {
        min-width: 100%;
      }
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

  &__component {
    z-index: 8;
    width: auto;
  }
}
</style>
