import { useState } from "react";
const resumes = [
  ["Software Engineering", "Loganth_Technical_Resume.pdf"],
  ["Cybersecurity & Networks", "Loganth_Cyber_Resume.pdf"],
  ["AI & Machine Learning", "Loganth_AIML_Resume.pdf"],
];
export default function Documents() {
  const [selected, set] = useState(0),
    [preview, show] = useState(false);
  const [name, file] = resumes[selected],
    url = "/resumes/" + file;
  return (
    <section className="reader">
      <h2>Résumés</h2>
      <fieldset>
        <legend>Choose a role</legend>
        {resumes.map(([role], i) => (
          <label key={role}>
            <input
              type="radio"
              name="role"
              checked={selected === i}
              onChange={() => {
                set(i);
                show(false);
              }}
            />
            {role}
          </label>
        ))}
      </fieldset>
      <nav className="links" aria-label="Résumé actions">
        <button aria-expanded={preview} onClick={() => show(!preview)}>
          {preview ? "Hide preview" : "Preview"}
        </button>
        <a target="_blank" rel="noopener" href={url}>
          Open in new tab
        </a>
        <a href={url} download={file}>
          Download
        </a>
      </nav>
      {preview && <iframe title={name + " résumé"} src={url + "#view=FitH"} />}
    </section>
  );
}
