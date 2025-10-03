import "./SignUp.css"
// import BuildCircuitImg from "../Images/SignUp_BG.png";
import GetImg from "../test.js"
export default function SignUpComponent(){
    

return <div className="MainContainer">

<div className="FormDiv">

<p style={{fontFamily:"font-family:verdana",color:"white"}}>Create Your Account</p>

<form className="SignUpForm" action="" method="post">

<input placeholder="Email"></input>
<input placeholder="Password"></input>
<input placeholder="Confirm-Password"></input>
<input placeholder="First Name"></input>
<input placeholder="Last Name"></input>
<input placeholder="Birth Date"></input>
<input placeholder="Company"></input>

<div><button className="SignUpButton"> Sign Up</button></div>
<div><button className="SignUpButton"> Back to Log in</button></div>

</form>

</div>

</div>



}