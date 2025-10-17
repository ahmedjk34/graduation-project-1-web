 "use client"
  import styles from "@/styles/compRec.module.css";
  import {useRouter} from "next/navigation"
 


  export default function GetCompRec(){

  return(<div className={styles.CompRecContainer}>

   <div className={styles.TopBar}>
        <h1>Component Recognizer</h1>
   </div>

    <input type="text" placeholder="Upload Image by URL" />
    or
    <input type="text" placeholder = "Upload a Local File" />
   </div>)

}