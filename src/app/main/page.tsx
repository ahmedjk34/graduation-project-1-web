"use client"
import styles from "../main.module.css";
import { Zap } from "lucide-react";
import { useRouter } from "next/navigation";
//component = API + UI

export default function GetMain() {
const router = useRouter();

const GoToExport= ()=>{
router.replace("/export-project")
}  

const GoToComponentRecognizer=()=>{
router.replace("/componentRecognizer")
}

const GoToSubject=()=>{
  router.replace("/Subject")
}

const GoToLogIn=()=>{
  router.replace("/login")
}

  return (
    <div>
      <div className={styles.topBar}>
        <Zap size={28} color="#3B82F6" />
      <div>
          <h2 className={styles.topBarTitle}>BuildCircuit</h2>
          <p className={styles.topBarSubtitle}>AI-Powered Circuit Design</p>
       </div>
        
        <button className={styles.topBarButton} onClick={GoToExport}>Export</button>
        <button className={styles.topBarButton} onClick={GoToComponentRecognizer}>Component Recognizer</button>
        <button onClick={GoToSubject} className={styles.topBarButton}>Subject</button>
        <button className={styles.topBarButton}>Simulator</button>
        <button className={styles.topBarButton}>PCB</button>
        <button onClick={GoToLogIn} className={styles.topBarButton} >Log out</button>

      </div>

      <div className={styles.coreMain}>
        <button className={styles.aiPoweredButton}>
          AI-Powered Circuit Design
        </button>

        <div className={styles.buildFaster}>
          <div>
            <h1 className={styles.buildTitle}>Build</h1>
            <h1 className={styles.buildTitle}>Circuits</h1>
          </div>
          <div>
            <h2 className={styles.buildSubtitle}>Smart</h2>
            <h2 className={styles.buildSubtitle}>Faster</h2>
          </div>
        </div>
      </div>
    </div>
  );
}
