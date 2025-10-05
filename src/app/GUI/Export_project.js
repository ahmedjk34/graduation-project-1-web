import "./Export_project.css"

export default function GetExportProject(){

return<div className="ExportContainer">

<div className="MainExport">

{/*  */}
<div className="ProjectInfo">
<h1>Export Project to External Simulator</h1>
<p>Project:</p>
<p>Author:</p>
<p>Last Modified:</p>
</div>
{/*  */}

<hr/>

{/* point list */}
<div>
<ul className="RadioList">
 <li><input type="radio" name="lang" id="multisim"/>Multisim (.ms14)</li> 
 <li><input type="radio" name="lang" id="proteus"/>Proteus (.DSN)</li>     
</ul>



</div>
{/*  */}



{/*  */}
<div></div>
{/*  */}



{/*  */}
<div></div>
{/*  */}



</div>

</div>


}


