 "use client"
  import styles from "@/styles/compRec.module.css";
  import {useRouter} from "next/navigation"
 


  export default function GetCompRec(){

  return(<div className={styles.CompRecContainer}>

   <div className={styles.TopBar}>
        <h1>Component Recognizer</h1>
   </div>

    <input type="text" placeholder="Upload Image by URL" className="uploadImage"/>
    or
    <input type="text" placeholder = "Upload a Local File" className="uploadImage"/>
    <input type="text" placeholder="or drag and drop an image" className="dashedInput"/>
   <div className={styles.DivDetClear}>
     <button className={styles.Detect_ClearButton}>detect</button>
     <button className={styles.Detect_ClearButton}>Clear</button>
   </div>
   </div>)

}