"use client"
import styles from "@/styles/export-project.module.css";
import {useRouter} from "next/navigation"


export default function GetExportProject() {
const router = useRouter();

const BackToMain= ()=>{
router.replace("main")
 }

  return (
    <div className={styles.exportContainer}>
     
      <div className={styles.mainExport}>
        <div className={styles.projectInfo}>
           <button onClick={BackToMain} className={styles.BackToMainButton}>BackToMain</button>         
          <h1 className={styles.projectTitle}>
            Export Project to External Simulator
          </h1>
          
          <p className={styles.projectText}>Project:</p>
          <p className={styles.projectText}>Author:</p>
          <p className={styles.projectText}>Last Modified:</p>
        </div>
              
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
