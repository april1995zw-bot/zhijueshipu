import { useState, type CSSProperties, type FormEvent } from 'react'
import { addDays } from '../domain/dates.ts'
import { policyForDay, withPolicySnapshot } from '../domain/days.ts'
import { entriesFromPreset, entriesOn, presetFromEntries, rescaleEntry, sumEntries } from '../domain/log.ts'
import { format1, macroCalories, macroRatios, netCarbs } from '../domain/nutrients.ts'
import { carbSignal, remainingNet } from '../domain/policy.ts'
import { formatDay } from './format.ts'
import { newId } from './id.ts'
import { SIGNAL_LABEL } from './labels.ts'
import { useApp } from './context.tsx'
import { MacroBar, signalClass } from './widgets.tsx'

export function TodayScreen() {
  const { state, today, route, go, notify, update, deleteEntry } = useApp()
  const [presetName, setPresetName] = useState('')
  const [presetError, setPresetError] = useState('')
  const day = entriesOn(state.entries, route.date)
  const profile = sumEntries(day)
  const ratios = macroRatios(profile)
  const net = netCarbs(profile)
  const policy = policyForDay(state.dayLogs, route.date, state.policy, today)
  const left = remainingNet(net, policy)
  const signal = carbSignal(net, policy.netCarbLimit)
  const tone = signalClass(signal)
  const turn =
    policy.netCarbLimit > 0 ? Math.max(0, Math.min(left / policy.netCarbLimit, 1)) * 360 : 0

  function savePreset(event: FormEvent) {
    event.preventDefault()
    const name = presetName.trim()
    if (!name) {
      setPresetError('先写一个名字。')
      return
    }
    if (entriesOn(state.entries, route.date).length === 0) {
      setPresetError('这天还没有记录，不能存成套餐。')
      return
    }
    update((current) => ({
      ...current,
      presets: [...current.presets, presetFromEntries(newId(), name, entriesOn(current.entries, route.date))],
    }))
    setPresetName('')
    setPresetError('')
    notify('已存成套餐')
  }

  function logPreset(id: string) {
    update((current) => {
      const preset = current.presets.find((item) => item.id === id)
      if (!preset) return current
      const additions = entriesFromPreset(
        preset,
        route.date,
        preset.items.map(() => newId()),
      )
      return withPolicySnapshot({ ...current, entries: [...current.entries, ...additions] }, route.date, today)
    })
    notify(`已记到${formatDay(route.date)}`)
  }

  return (
    <div className="stack">
      <header className="page-head">
        <div className="date-row">
          <button type="button" onClick={() => go({ date: addDays(route.date, -1) }, 'push')}>
            上一日
          </button>
          <h1>{route.date === today ? '今日' : formatDay(route.date)}</h1>
          <button type="button" onClick={() => go({ date: addDays(route.date, 1) }, 'push')}>
            下一日
          </button>
        </div>
        {route.date === today ? <p className="muted">{formatDay(route.date)}</p> : null}
        {route.date !== today ? (
          <button type="button" onClick={() => go({ date: today }, 'push')}>
            回到今天
          </button>
        ) : null}
      </header>

      <section className="stack">
        <h2 className="sr">净碳水</h2>
        <button type="button" className="pill" onClick={() => go({ tab: 'me', screen: { kind: 'main' } }, 'push')}>
          {route.date === today ? policy.name : `这天按${policy.name}`}
        </button>
        <div
          className={`ring ${tone}`}
          style={{ '--turn': `${turn}deg` } as CSSProperties}
          role="img"
          aria-label={`已吃 ${format1(net)} 克，上限 ${format1(policy.netCarbLimit)} 克，${SIGNAL_LABEL[signal]}`}
        >
          <div className="ring-hole">
            <p className="muted">{left >= 0 ? '还可以吃' : '超出了'}</p>
            <p className={`hero-num ${tone}`}>{format1(Math.abs(left))}</p>
            <p className="muted">克净碳水</p>
          </div>
        </div>
        <p className="num">
          已吃 {format1(net)} / {format1(policy.netCarbLimit)} g
          <span className={tone}> {SIGNAL_LABEL[signal]}</span>
        </p>
      </section>

      <section className="section stack">
        <h2>热量比例</h2>
        <MacroBar label="实际" ratios={ratios} />
        <MacroBar
          label="目标"
          ratios={{
            fat: policy.fatRatio,
            protein: policy.proteinRatio,
            carb: policy.carbRatio,
          }}
        />
        <dl className="stats">
          <div>
            <dt>热量</dt>
            <dd className="num">{format1(macroCalories(profile))}</dd>
            <dd>kcal</dd>
          </div>
          <div>
            <dt>脂肪</dt>
            <dd className="num">{format1(profile.fat)} g</dd>
            <dd className="num">{format1(ratios.fat * 100)}%</dd>
          </div>
          <div>
            <dt>蛋白质</dt>
            <dd className="num">{format1(profile.protein)} g</dd>
            <dd className="num">{format1(ratios.protein * 100)}%</dd>
          </div>
          <div>
            <dt>净碳水</dt>
            <dd className="num">{format1(net)} g</dd>
            <dd className="num">{format1(ratios.carb * 100)}%</dd>
          </div>
        </dl>
        <p className="muted num">
          目标 {format1(policy.fatRatio * 100)}% 脂肪，{format1(policy.proteinRatio * 100)}% 蛋白质，
          {format1(policy.carbRatio * 100)}% 碳水
        </p>
      </section>

      <section className="section stack">
        <h2>今天吃了</h2>
        {day.length === 0 ? (
          <p>还没有记录。去食谱里点「我吃了这道菜」，或记一笔食材。</p>
        ) : (
          <ul className="stack">
            {day.map((entry) => {
              const step = entry.unit === 'g' ? 10 : 0.5
              const nextDown = entry.quantity - step
              return (
                <li key={entry.id} className="entry">
                  <div className="entry-top">
                    <p className="grow wrap">{entry.name}</p>
                    <p className="num">{entry.amountLabel}</p>
                  </div>
                  <p className="muted num">净碳 {format1(netCarbs(entry.nutrients))} g</p>
                  <div className="actions">
                    <button
                      type="button"
                      aria-label={entry.unit === 'g' ? '减少 10 克' : '减少 0.5 份'}
                      disabled={nextDown <= 0}
                      onClick={() =>
                        update((current) => ({
                          ...current,
                          entries: current.entries.map((item) =>
                            item.id === entry.id ? rescaleEntry(item, item.quantity - step) : item,
                          ),
                        }))
                      }
                    >
                      {entry.unit === 'g' ? '−10' : '−0.5'}
                    </button>
                    <button
                      type="button"
                      aria-label={entry.unit === 'g' ? '增加 10 克' : '增加 0.5 份'}
                      onClick={() =>
                        update((current) => ({
                          ...current,
                          entries: current.entries.map((item) =>
                            item.id === entry.id ? rescaleEntry(item, item.quantity + step) : item,
                          ),
                        }))
                      }
                    >
                      {entry.unit === 'g' ? '+10' : '+0.5'}
                    </button>
                    <button type="button" onClick={() => deleteEntry(entry)}>
                      删除
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <button type="button" onClick={() => go({ screen: { kind: 'log-food', foodId: null }, q: '', light: '' }, 'push')}>
          记一笔食材
        </button>
      </section>

      <section className="section stack">
        <h2>套餐</h2>
        <form className="stack" onSubmit={savePreset}>
          <div className="field">
            <label htmlFor="preset-name">把这天存成套餐</label>
            <input
              id="preset-name"
              name="preset-name"
              autoComplete="off"
              spellCheck={false}
              placeholder="例如 工作日早餐…"
              value={presetName}
              onChange={(event) => setPresetName(event.target.value)}
            />
          </div>
          {presetError ? <p className="error">{presetError}</p> : null}
          <button type="submit">保存套餐</button>
        </form>
        {state.presets.length === 0 ? <p className="muted">还没有套餐。</p> : null}
        <ul>
          {state.presets.map((preset) => (
            <li key={preset.id} className="entry">
              <div className="entry-top">
                <p className="grow wrap">{preset.name}</p>
                <button type="button" onClick={() => logPreset(preset.id)}>
                  记入这天
                </button>
              </div>
              <p className="muted">{preset.items.length} 项</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
