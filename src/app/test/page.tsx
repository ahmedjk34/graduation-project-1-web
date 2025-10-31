"use client"
import styles from "@/styles/test.module.css";
import { useRouter } from "next/navigation";

export default function GetExportProject(){
const router = useRouter();

const BackToMain= ()=>{
      router.replace("main");
}
      
return(<div className={styles.exportContainer}>
<div className={styles.mainOfContainer}>

{/*  firstDiv */}

<div >
<button onClick={BackToMain}>BackToMain</button>
<h1>Export Project to External simulator</h1>
<p className={styles.paragraphInfo}>Project:</p>
<p className={styles.paragraphInfo}>Author:</p>
<p className={styles.paragraphInfo}>Last Modified:</p>
</div>


{/* secend Div */}

<div>
    
<ul className={styles.ProgramUnorderList}>

<li>
      <input type="radio" name="lang" id="multisim" />
      Maltisim(.ms14)
</li>

<li>
     <input type="radio" name="lang" id="multisim" />
     Protous(.DSN)
</li>    

</ul>
</div>

{/* third Div:  */}


</div>
</div>);

}


