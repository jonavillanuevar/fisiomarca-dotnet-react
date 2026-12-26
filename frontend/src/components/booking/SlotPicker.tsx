import type { AvailabilitySlot, SlotState } from '../../types/appointments'

function slotStateLabel(state: SlotState): string {
  switch (state) {
    case 'occupied':
      return 'Ocupado'
    case 'past':
      return 'Ya pasó'
    case 'outside':
      return 'No cabe'
    default:
      return 'Disponible'
  }
}

interface SlotPickerProps {
  slots: AvailabilitySlot[]
  selected: string | null
  onSelect: (startTime: string) => void
}

/** Franjas de 30 minutos agrupadas en mañana (07:00–11:00) y tarde (14:00–18:00). */
export function SlotPicker({ slots, selected, onSelect }: SlotPickerProps) {
  const morning = slots.filter((slot) => slot.startTime < '12:00')
  const afternoon = slots.filter((slot) => slot.startTime >= '12:00')

  const renderGroup = (title: string, group: AvailabilitySlot[]) => {
    if (group.length === 0) return null

    return (
      <div>
        <p className="v2-label mb-2.5">{title}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
          {group.map((slot) => {
            const isSelected = selected === slot.startTime

            return (
              <button
                key={slot.startTime}
                type="button"
                disabled={!slot.available}
                aria-pressed={isSelected}
                aria-label={
                  slot.available
                    ? `${slot.startTime} a ${slot.endTime}`
                    : `${slot.startTime} ${slotStateLabel(slot.state).toLowerCase()}`
                }
                onClick={() => onSelect(slot.startTime)}
                className={`rounded-[1.1rem] border px-3 py-2.5 text-left transition duration-200 ${
                  isSelected
                    ? 'border-electric bg-electric text-white shadow-[0_14px_28px_-14px_rgba(31,91,255,0.8)]'
                    : slot.available
                      ? 'border-line bg-white text-ink hover:-translate-y-0.5 hover:border-electric/40 hover:shadow-[0_14px_28px_-20px_rgba(31,91,255,0.6)]'
                      : 'cursor-not-allowed border-line bg-mist/70 text-muted/55'
                }`}
              >
                <span
                  className={`block text-sm font-extrabold tracking-[-0.02em] ${
                    !slot.available ? 'line-through decoration-muted/40' : ''
                  }`}
                >
                  {slot.startTime}
                </span>
                <span
                  className={`mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.06em] ${
                    isSelected
                      ? 'text-white/80'
                      : slot.available
                        ? 'text-muted'
                        : 'text-muted/60'
                  }`}
                >
                  {slot.available ? `Hasta ${slot.endTime}` : slotStateLabel(slot.state)}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {renderGroup('Mañana', morning)}
      {renderGroup('Tarde', afternoon)}
    </div>
  )
}
