const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "studypilot_tasks_v1";
let tasks = loadTasks();

function loadTasks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveTasks() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
function dateOnly(date) {
  const y = date.getFullYear(), m = String(date.getMonth()+1).padStart(2,"0"), d = String(date.getDate()).padStart(2,"0");
  return `${y}-${m}-${d}`;
}
function prettyDate(value) {
  return new Date(value + "T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
}
function render() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.done).length;
  const hours = tasks.reduce((sum,t) => sum + t.hours,0);
  const percent = total ? Math.round(completed/total*100) : 0;
  $("totalTasks").textContent = total;
  $("completedTasks").textContent = completed;
  $("studyHours").textContent = hours;
  $("progress").textContent = percent + "%";
  $("ringValue").textContent = percent + "%";
  $("progressRing").style.background = `conic-gradient(#6c5ce7 ${percent*3.6}deg,#eeeefa 0deg)`;
  $("progressMessage").textContent = total ? (percent === 100 ? "Amazing work! You completed your plan." : "Every completed task brings you closer to your goal.") : "Your study journey starts here.";
  const list = $("taskList");
  if (!total) {
    list.innerHTML = '<div class="empty-state"><span>📝</span><h3>No study tasks yet</h3><p>Generate a plan above and your tasks will appear here.</p></div>';
    return;
  }
  list.innerHTML = "";
  [...tasks].sort((a,b)=>a.date.localeCompare(b.date)).forEach(task => {
    const item = document.createElement("div");
    item.className = "task-item" + (task.done ? " completed" : "");
    const check = document.createElement("input");
    check.type = "checkbox"; check.className = "task-check"; check.checked = task.done;
    check.setAttribute("aria-label","Mark " + task.topic + " complete");
    check.addEventListener("change",()=>{task.done=check.checked;saveTasks();render();});
    const info = document.createElement("div"); info.className="task-info";
    const title = document.createElement("strong"); title.textContent=task.topic;
    const detail = document.createElement("small"); detail.textContent=`${task.subject} · ${task.hours} hour${task.hours===1?"":"s"}`;
    info.append(title,detail);
    const date = document.createElement("span"); date.className="task-date"; date.textContent=prettyDate(task.date);
    const del = document.createElement("button"); del.className="delete-btn"; del.type="button"; del.textContent="×"; del.setAttribute("aria-label","Delete task");
    del.addEventListener("click",()=>{tasks=tasks.filter(t=>t.id!==task.id);saveTasks();render();});
    item.append(check,info,date,del); list.append(item);
  });
}

$("plannerForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const subject = $("subject").value.trim();
  const topics = $("topics").value.split(",").map(t=>t.trim()).filter(Boolean);
  const examDate = $("examDate").value;
  const hoursPerDay = Number($("hoursPerDay").value);
  const today = new Date(); today.setHours(0,0,0,0);
  const deadline = new Date(examDate + "T00:00:00");
  if (!subject || !topics.length) return alert("Please enter a subject and at least one topic.");
  if (deadline < today) return alert("Please choose today or a future exam date.");
  if (!Number.isInteger(hoursPerDay) || hoursPerDay < 1 || hoursPerDay > 12) return alert("Choose between 1 and 12 study hours per day.");

  const availableDays = Math.max(1,Math.ceil((deadline-today)/86400000));
  const start = new Date(today);
  const perTopic = Math.max(1,Math.min(2,Math.floor(hoursPerDay/topics.length) || 1));
  const newTasks = topics.map((topic,index)=>{
    const dayOffset = Math.min(availableDays-1,Math.floor(index*availableDays/topics.length));
    const scheduled = new Date(start); scheduled.setDate(start.getDate()+dayOffset);
    return {id:Date.now()+"_"+index,subject,topic,date:dateOnly(scheduled),hours:perTopic,done:false};
  });
  tasks = tasks.concat(newTasks);
  saveTasks(); render();
  $("plannerForm").reset(); $("hoursPerDay").value=2;
  alert(`Your study plan is ready! ${newTasks.length} topic tasks added. Review the dates and adjust your routine as needed.`);
});

$("clearCompleted").addEventListener("click",()=>{
  tasks=tasks.filter(t=>!t.done); saveTasks(); render();
});
$("examDate").min = dateOnly(new Date());
render();
