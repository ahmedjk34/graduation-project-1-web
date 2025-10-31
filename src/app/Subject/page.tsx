 "use client"
import styles from "@/styles/subject.module.css";
 import {useRouter} from "next/navigation"
 
 
export default function GetSubject(){

 const router = useRouter();

 const BackToMain= ()=>{
  router.replace("main")
 }

 return <div className={styles.subjectContainer}>
 {/* TopBar */}
 <div className={styles.topBar}>


 </div>

{/* mainDiv */}
   <div className={styles.MainDiv}>
{/* MainButton */}
<div className={styles.MainButotn}>

</div>



<div className={styles.showingDiv}>

</div>

   </div>





 </div>   
    
}