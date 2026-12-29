import { Fragment, useEffect, useState } from 'react';
import { loadMyReport } from '../services/report';
import { CARD_SUBJECTS, TRAITS } from '../lib/reportFields';

const CSS = `
.rs{width:190mm;margin:0 auto;padding:3mm;box-sizing:border-box;background:#fff;color:#000;font:9.5pt "Times New Roman",serif}
.rs h1,.rs h2{text-align:center;margin:1mm 0;font:bold 14pt Arial,sans-serif}
.rs table{border-collapse:collapse;width:100%}
.rs td,.rs th{border:1px solid #000;padding:0 1mm;height:5.6mm;text-align:center}
.rs .l{text-align:left}
.rs .v{writing-mode:vertical-rl;transform:rotate(180deg);height:22mm;margin:auto;font-size:8pt;text-transform:uppercase}
.rs .line{display:flex;flex-wrap:wrap;gap:1mm 3mm;margin:1.5mm 0}
.rs .f{flex:1;display:flex;gap:1mm;white-space:nowrap}
.rs .f b{flex:1;border-bottom:1px solid #000;text-align:center;min-width:12mm;min-height:4mm}
.rs .next{margin-left:auto;width:55mm}
.rs .cols{display:grid;grid-template-columns:1fr 57mm;gap:2mm;align-items:start;margin-top:2mm}
.rs .foot{display:grid;grid-template-columns:1fr 42mm;gap:6mm;margin-top:3mm}
.rs .foot .f{margin-bottom:3.5mm}
.rs .sign{border-top:1px solid #000;width:100mm;margin:9mm auto 0;text-align:center;font-weight:bold}
@media print{
  @page{size:A4;margin:7mm}
  body *{visibility:hidden}
  .rs,.rs *{visibility:visible}
  .rs{position:absolute;left:0;top:0}
}`;

const date = (d) => d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB') : '';
const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const gradeOf = (p) => p == null ? '' : p >= 70 ? 'A' : p >= 60 ? 'B' : p >= 50 ? 'C' : p >= 40 ? 'D' : 'E';
const dotted = (s) => (s ? s.split('').join('.') : '');
const Field = ({ label, value }) => <span className="f">{label}: <b>{value}</b></span>;

export default function PrintReadyReportSheet({ schoolName }) {
  const [data, setData] = useState();
  const [error, setError] = useState('');
  useEffect(() => { loadMyReport().then(setData).catch((e) => setError(e.message)); }, []);

  if (error) return <p role="alert" className="p-4 text-red-700">Could not load your result: {error}</p>;
  if (data === undefined) return <p className="p-4">Loading your result…</p>;
  if (!data) return <p className="p-4">Results for this term are currently being compiled and awaiting administrative approval.</p>;

  const { term, report, scores = [] } = data;
  const bySubject = Object.fromEntries((scores ?? []).map((s) => [s.subject, s]));
  const subjects = [...CARD_SUBJECTS, ...Object.keys(bySubject).filter((s) => !CARD_SUBJECTS.includes(s))];
  const sum = (k) => (scores ?? []).reduce((n, s) => n + Number(s[k] ?? 0), 0);
  const ratings = report.affective_psychomotor_ratings;

  return (
    <div className="overflow-x-auto p-2">
      <style>{CSS}</style>
      <button className="mb-3 rounded bg-slate-900 px-4 py-2 text-white print:hidden" onClick={() => window.print()}>
        Print or save as PDF
      </button>
      <article className="rs">
        <table className="next"><tbody>
          <tr><td className="l">Next term begins: {date(term.next_term_begins)}</td></tr>
          <tr><td className="l">Next term ends: {date(term.next_term_ends)}</td></tr>
        </tbody></table>
        <h1>{schoolName}</h1>
        <h2>(REPORT SHEET)</h2>
        <div className="line">
          <Field label="Report for" value={term.term_name} />
          <Field label="Term ending" value={date(term.term_ending_date)} />
          <Field label="Session" value={term.session_year} />
          <Field label="Admin. No" value={data.admission_number} />
        </div>
        <div className="line"><Field label="Name" value={data.name} /><Field label="Class" value={data.class} /></div>
        <div className="line">
          <Field label="No. on roll" value={data.number_on_roll} />
          <Field label="Percentage" value={report.overall_percentage != null && `${report.overall_percentage}%`} />
          {data.position && <Field label="Position" value={ordinal(data.position)} />}
        </div>
        <div className="line">
          <Field label="No. of times school opens" value={report.times_school_opened} />
          <Field label="No. of times present" value={report.times_present} />
        </div>

        <div className="cols">
          <table>
            <thead><tr>
              <th className="l">SUBJECTS</th>
              {['C/A', 'Exam', 'Marks obtained', 'Marks obtainable', 'Class teacher’s remark', 'Teacher’s signature']
                .map((h) => <th key={h}><div className="v">{h}</div></th>)}
            </tr></thead>
            <tbody>
              {subjects.map((name) => {
                const s = bySubject[name];
                return (
                  <tr key={name}>
                    <td className="l">{name}</td>
                    {(s ? [s.ca, s.exam, s.total, 100, s.remark, dotted(s.initials)] : Array(6).fill('–'))
                      .map((v, i) => <td key={i}>{v}</td>)}
                  </tr>
                );
              })}
              <tr>
                <th className="l">TOTAL</th>
                <th>{sum('ca')}</th><th>{sum('exam')}</th><th>{sum('total')}</th>
                <th>{(scores?.length ?? 0) * 100}</th><th /><th />
              </tr>
            </tbody>
          </table>
          <table>
            <thead><tr><th /><th>SCORE</th></tr></thead>
            <tbody>
              {TRAITS.map(([group, traits]) => (
                <Fragment key={group}>
                  <tr><th className="l" colSpan={2}>{group}</th></tr>
                  {traits.map((t) => <tr key={t}><td className="l">{t}</td><td>{ratings[t]}</td></tr>)}
                </Fragment>
              ))}
              <tr><th className="l">TOTAL SCORE</th><th>{report.total_behavioral_score || ''}</th></tr>
            </tbody>
          </table>
        </div>

        <div className="foot">
          <div>
            <p className="line"><Field label="Promoted to" value={report.promoted_to} /></p>
            <p className="line"><Field label="Class teacher’s comment" value={report.class_teacher_comment} /></p>
            <p className="line"><Field label="Head teacher’s comment" value={report.head_teacher_comment} /></p>
            <p className="line"><Field label="Parent’s comment" /></p>
            <p className="line"><span className="f"><b /></span></p>
          </div>
          <div>
            <p className="line"><Field label="GRADE" value={gradeOf(report.overall_percentage)} /></p>
            <b><u>KEY</u></b>
            {['A - Excellent - 5', 'B - Very Good - 4', 'C - Good - 3', 'D - Fair - 2', 'E - Poor - 1']
              .map((k) => <div key={k}>{k}</div>)}
          </div>
        </div>
        <div className="sign">Date, signature & school stamp</div>
      </article>
    </div>
  );
}
