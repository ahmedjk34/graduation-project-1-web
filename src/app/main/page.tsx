"use client"
import styles from "../main.module.css";
import { Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import Image from 'next/image';
import MyImage from './src/app/assets/images/auth/electricManIcon.png';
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
  router.replace("/subject")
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
{/*  */}
        
       <Image
        src="/images/auth/ElectricMan2.png" 
        alt="Electric Man Icon"
        width={100}   
        height={100}  
        />
        
{/*  */}
        </div>         
      </div>
    </div>
  );
}
