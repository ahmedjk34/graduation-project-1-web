 "use client"
 import styles from "../Subject.module.css";
 import {useRouter} from "next/navigation"
 
 
export default function GetSubject(){

 const router = useRouter();

 const BackToMain= ()=>{
  router.replace("main")
 }

 return <div>
    <button className="BackToMainButton" onClick={BackToMain}>BackToMain</button>
 </div>   
    
}