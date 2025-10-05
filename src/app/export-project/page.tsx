import styles from "@/styles/export-project.module.css";

export default function GetExportProject() {
  return (
    <div className={styles.exportContainer}>
      <div className={styles.mainExport}>
        <div className={styles.projectInfo}>
          <h1 className={styles.projectTitle}>
            Export Project to External Simulator
          </h1>
          <p className={styles.projectText}>Project:</p>
          <p className={styles.projectText}>Author:</p>
          <p className={styles.projectText}>Last Modified:</p>
        </div>

        <hr />

        <div>
          <ul className={styles.radioList}>
            <li>
              <input type="radio" name="lang" id="multisim" />
              Multisim (.ms14)
            </li>
            <li>
              <input type="radio" name="lang" id="proteus" />
              Proteus (.DSN)
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
