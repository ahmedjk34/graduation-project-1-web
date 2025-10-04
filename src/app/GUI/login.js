import "./LogIn.css"

export default function LogInComponent (){

return <div className="LogInMain">
<div className="CoreMain">
 
<div className="LogInYourAccount">
    <h2>Log in to your Account</h2>
    <h4>welcome back! Select method to log in</h4>
</div>

{/* ////////////////////// */}

<div>
<button className="LogInButton">Google</button>
<button className="LogInButton">Facebook</button>
</div>

{/* <hr/> */}
{/* ////////////////////// */}

<div className="inputClass">

<input placeholder="  Email" type="email"></input>
<input placeholder="  Password" type="password"></input>

<div>   
 
<input  type="checkBox"></input>
 
</div>

</div>


<div>
<button className="LogInButton">Log In</button>
</div>

<p>Don't have an account? <a href="">Create an account</a></p>
</div>

</div>

}
