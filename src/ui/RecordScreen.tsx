import { useEffect, useRef, useState, type FormEvent } from 'react'
import { writeSensation } from '../domain/days.ts'
import { addDays, dateRange } from '../domain/dates.ts'
import { format1 } from '../domain/nutrients.ts'
import type { DailyElectrolytes, DailyWeight } from '../domain/types.ts'
import { useApp } from './context.tsx'
import { formatDay, formatInt } from './format.ts'
import { readNumber } from './number.ts'

function pointsIn(weights: readonly DailyWeight[], end: string, span: number) {
  return dateRange(end, span).flatMap((date, index) => {
    const found = weights.find((item) => item.date === date)
    return found ? [{ date, kg: found.kg, index }] : []
  })
}

function WeightChart({
  points,
  span,
}: {
  points: readonly { date: string; kg: number; index: number }[]
  span: number
}) {
  if (points.length === 0) return null
  const width = 320
  const height = 96
  const pad = 8
  const kgs = points.map((point) => point.kg)
  const min = Math.min(...kgs)
  const max = Math.max(...kgs)
  const spread = max - min
  const xAt = (index: number) => (span <= 1 ? width / 2 : pad + (index / (span - 1)) * (width - pad * 2))
  const yAt = (kg: number) => {
    if (spread === 0) return height / 2
    return pad + ((max - kg) / spread) * (height - pad * 2)
  }
  const label = points.map((point) => `${formatDay(point.date)} ${format1(point.kg)} kg`).join('，')
  return (
    <figure className="stack">
      <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="#2a2a2a" />
        {points.length > 1 ? (
          <polyline
            fill="none"
            stroke="#f4f4f4"
            strokeWidth="1.5"
            points={points.map((point) => `${xAt(point.index)},${yAt(point.kg)}`).join(' ')}
          />
        ) : null}
        {points.map((point) => (
          <circle key={point.date} cx={xAt(point.index)} cy={yAt(point.kg)} r="2.5" fill="#f4f4f4" />
        ))}
      </svg>
      <figcaption className="wrap">{label}</figcaption>
      <table>
        <caption className="sr">体重记录</caption>
        <thead>
          <tr>
            <th scope="col">日期</th>
            <th scope="col">公斤</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <td>{formatDay(point.date)}</td>
              <td className="num">{format1(point.kg)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

const SENSATION_TAGS = [
  '头脑清明',
  '精力平稳',
  '饱腹感好',
  '饭后犯困',
  '饥饿感强',
  '头晕/缺电解质',
  '睡眠良好',
  '运动状态佳',
] as const

export function RecordScreen() {
  const { state, today, route, go, update, notify } = useApp()
  const [span, setSpan] = useState<7 | 14>(7)
  const savedKg = state.weights.find((item) => item.date === route.date)?.kg
  const [kg, setKg] = useState(savedKg === undefined ? '' : String(savedKg))
  const [kgError, setKgError] = useState('')
  const weightRef = useRef<HTMLInputElement>(null)
  const [waterAdd, setWaterAdd] = useState('')
  const [waterError, setWaterError] = useState('')
  const [sodium, setSodium] = useState('')
  const [potassium, setPotassium] = useState('')
  const [magnesium, setMagnesium] = useState('')
  const [electrolyteError, setElectrolyteError] = useState('')
  const savedSensation = state.dayLogs.find((item) => item.date === route.date)?.sensation
  const [sensationNote, setSensationNote] = useState(savedSensation?.note ?? '')

  useEffect(() => {
    setSensationNote(savedSensation?.note ?? '')
  }, [route.date, savedSensation?.note])

  useEffect(() => {
    setKg(savedKg === undefined ? '' : String(savedKg))
  }, [route.date, savedKg])

  const water = state.water.find((item) => item.date === route.date)?.ml ?? 0
  const electrolytes = state.electrolytes.find((item) => item.date === route.date)
  const points = pointsIn(state.weights, route.date, span)
  const todayWeight = state.weights.some((item) => item.date === route.date)

  function saveWeight(event: FormEvent) {
    event.preventDefault()
    const value = readNumber(kg)
    if (value === null || value <= 0) {
      setKgError('体重要大于 0。')
      weightRef.current?.focus()
      return
    }
    update((current) => ({
      ...current,
      weights: [...current.weights.filter((item) => item.date !== route.date), { date: route.date, kg: value }],
    }))
    setKgError('')
    notify('已记下体重')
  }

  function addWater(amount: number) {
    if (!(amount > 0)) {
      setWaterError('毫升要大于 0。')
      return
    }
    update((current) => {
      const previous = current.water.find((item) => item.date === route.date)?.ml ?? 0
      return {
        ...current,
        water: [...current.water.filter((item) => item.date !== route.date), { date: route.date, ml: previous + amount }],
      }
    })
    setWaterAdd('')
    setWaterError('')
    notify(`已加上 ${formatInt(amount)} ml`)
  }

  function addElectrolyte(extra: Pick<DailyElectrolytes, 'sodiumMg' | 'potassiumMg' | 'magnesiumMg'>) {
    update((current) => {
      const previous = current.electrolytes.find((item) => item.date === route.date)
      const next: DailyElectrolytes = {
        date: route.date,
        sodiumMg: (previous?.sodiumMg ?? 0) + extra.sodiumMg,
        potassiumMg: (previous?.potassiumMg ?? 0) + extra.potassiumMg,
        magnesiumMg: (previous?.magnesiumMg ?? 0) + extra.magnesiumMg,
      }
      return {
        ...current,
        electrolytes: [...current.electrolytes.filter((item) => item.date !== route.date), next],
      }
    })
    notify('已加上电解质')
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div className="date-row">
          <button type="button" onClick={() => go({ date: addDays(route.date, -1) }, 'push')}>
            上一日
          </button>
          <h1>体知</h1>
          <button type="button" onClick={() => go({ date: addDays(route.date, 1) }, 'push')}>
            下一日
          </button>
        </div>
        <p className="muted">{formatDay(route.date)}</p>
      </header>

      <section className="stack">
        <h2>体重</h2>
        <form className="stack" onSubmit={saveWeight}>
          <div className="field">
            <label htmlFor="weight">体重（kg）</label>
            <input
              ref={weightRef}
              id="weight"
              name="weight"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              autoComplete="off"
              value={kg}
              onChange={(event) => setKg(event.target.value)}
            />
          </div>
          {kgError ? <p className="error">{kgError}</p> : null}
          <button type="submit">记下体重</button>
        </form>
        <div className="actions">
          <button type="button" aria-pressed={span === 7} onClick={() => setSpan(7)}>
            7 天
          </button>
          <button type="button" aria-pressed={span === 14} onClick={() => setSpan(14)}>
            14 天
          </button>
        </div>
        {points.length === 0 ? <p>还没有体重。先记下今天的。</p> : <WeightChart points={points} span={span} />}
        {!todayWeight && points.length > 0 ? <p className="muted">今天还没记。上面是这几天已经记下的。</p> : null}
      </section>

      <section className="section stack">
        <h2>饮水</h2>
        <p className="num">{formatInt(water)} ml</p>
        <div className="actions">
          <button type="button" onClick={() => addWater(250)}>
            加上 250 ml
          </button>
          <button type="button" onClick={() => addWater(500)}>
            加上 500 ml
          </button>
        </div>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault()
            const amount = readNumber(waterAdd)
            if (amount === null) {
              setWaterError('先填写毫升。')
              return
            }
            addWater(amount)
          }}
        >
          <div className="field">
            <label htmlFor="water">自定义毫升</label>
            <input
              id="water"
              name="water"
              type="number"
              inputMode="decimal"
              min="0"
              step="1"
              autoComplete="off"
              value={waterAdd}
              onChange={(event) => setWaterAdd(event.target.value)}
            />
          </div>
          {waterError ? <p className="error">{waterError}</p> : null}
          <button type="submit">加上这些水</button>
        </form>
      </section>

      <section className="section stack">
        <h2>电解质</h2>
        <dl className="stats">
          <div>
            <dt>钠</dt>
            <dd className="num">{formatInt(electrolytes?.sodiumMg ?? 0)}</dd>
            <dd>mg</dd>
          </div>
          <div>
            <dt>钾</dt>
            <dd className="num">{formatInt(electrolytes?.potassiumMg ?? 0)}</dd>
            <dd>mg</dd>
          </div>
          <div>
            <dt>镁</dt>
            <dd className="num">{formatInt(electrolytes?.magnesiumMg ?? 0)}</dd>
            <dd>mg</dd>
          </div>
        </dl>
        <div className="actions">
          {state.shortcuts.map((shortcut) => (
            <button
              key={shortcut.id}
              type="button"
              onClick={() =>
                addElectrolyte({
                  sodiumMg: shortcut.sodiumMg,
                  potassiumMg: shortcut.potassiumMg,
                  magnesiumMg: shortcut.magnesiumMg,
                })
              }
            >
              {shortcut.label}
            </button>
          ))}
        </div>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault()
            const sodiumMg = sodium.trim() === '' ? 0 : readNumber(sodium)
            const potassiumMg = potassium.trim() === '' ? 0 : readNumber(potassium)
            const magnesiumMg = magnesium.trim() === '' ? 0 : readNumber(magnesium)
            if (sodiumMg === null || potassiumMg === null || magnesiumMg === null) {
              setElectrolyteError('毫克要是数字。空着当作 0。')
              return
            }
            if (sodiumMg < 0 || potassiumMg < 0 || magnesiumMg < 0) {
              setElectrolyteError('毫克不能是负数。')
              return
            }
            if (sodiumMg === 0 && potassiumMg === 0 && magnesiumMg === 0) {
              setElectrolyteError('至少填一项大于 0 的毫克。')
              return
            }
            addElectrolyte({ sodiumMg, potassiumMg, magnesiumMg })
            setSodium('')
            setPotassium('')
            setMagnesium('')
            setElectrolyteError('')
          }}
        >
          <div className="field">
            <label htmlFor="sodium">追加钠（mg）</label>
            <input id="sodium" name="sodium" type="number" inputMode="decimal" min="0" step="1" autoComplete="off" value={sodium} onChange={(event) => setSodium(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="potassium">追加钾（mg）</label>
            <input id="potassium" name="potassium" type="number" inputMode="decimal" min="0" step="1" autoComplete="off" value={potassium} onChange={(event) => setPotassium(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="magnesium">追加镁（mg）</label>
            <input id="magnesium" name="magnesium" type="number" inputMode="decimal" min="0" step="1" autoComplete="off" value={magnesium} onChange={(event) => setMagnesium(event.target.value)} />
          </div>
          {electrolyteError ? <p className="error">{electrolyteError}</p> : null}
          <button type="submit">加上这些电解质</button>
        </form>
        <button type="button" onClick={() => go({ screen: { kind: 'shortcuts' } }, 'push')}>
          编辑快捷
        </button>
      </section>

      <section className="section stack">
        <h2>身体知觉</h2>
        <p className="muted">可以不填。点一下记下，再点一下取消。</p>
        <div className="tags" role="group" aria-label="身体知觉">
          {SENSATION_TAGS.map((tag) => {
            const on = savedSensation?.tags.includes(tag) ?? false
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  const current = savedSensation?.tags ?? []
                  const tags = on ? current.filter((item) => item !== tag) : [...current, tag]
                  const note = sensationNote.trim()
                  update((value) =>
                    writeSensation(value, route.date, today, { tags, note: note || undefined }),
                  )
                }}
              >
                {tag}
              </button>
            )
          })}
        </div>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault()
            const note = sensationNote.trim()
            update((value) =>
              writeSensation(value, route.date, today, { tags: savedSensation?.tags ?? [], note: note || undefined }),
            )
            notify(note || (savedSensation?.tags.length ?? 0) > 0 ? '已记下身体知觉' : '这天没有身体知觉')
          }}
        >
          <div className="field">
            <label htmlFor="sensation-note">随手记</label>
            <input
              id="sensation-note"
              name="sensation-note"
              autoComplete="off"
              value={sensationNote}
              onChange={(event) => setSensationNote(event.target.value)}
              onBlur={() => {
                const note = sensationNote.trim()
                if (note === (savedSensation?.note ?? '')) return
                update((value) =>
                  writeSensation(value, route.date, today, {
                    tags: savedSensation?.tags ?? [],
                    note: note || undefined,
                  }),
                )
              }}
            />
          </div>
          <button type="submit">记下这句话</button>
        </form>
      </section>
    </div>
  )
}
