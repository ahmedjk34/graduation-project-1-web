 "use client"
import styles from "@/styles/subject.module.css";
 import {useRouter} from "next/navigation"
 import Image from 'next/image';

 
export default function GetSubject(){

 const router = useRouter();

 const BackToMain= ()=>{
  router.replace("main")
 }

 return <div className={styles.subjectContainer}>
 {/* TopBar */}
 <div className={styles.topBar}>

 <h1 className={styles.headTopBar}>SW project</h1>
 <p className={styles.parTopBar}>Fall 2025 --- D. Haya</p>
 
 </div>

{/* mainDiv */}
   <div className={styles.MainDiv}>

{/* MainButton */}
   <div className={styles.MainButton}>
   
   <button>Quiz</button>
   <button>Lecture</button>
   <button>Slide</button>
   <button>MyProject</button>
   <button>Mark</button>
   
   </div>



  <div className={styles.showingDiv}>

  <div className={styles.QuizDiv}><h3>Quiz</h3></div> 
  <div className={styles.QuizDiv}><h3>assigment</h3></div>
  <div className={styles.QuizDiv}><h3>Midterm</h3></div>
  <div className={styles.QuizDiv}><h3>Final</h3></div> 

  </div>



</div>




</div>   
    
}