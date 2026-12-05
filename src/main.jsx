import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import Admin from './Admin.jsx';
import RecipeIngredients from './RecipeIngredients.jsx';
import Ingredients from './Ingredients.jsx';
import ShoppingLists from './ShoppingLists.jsx';

async function api(path, method='GET', body) {
  const token=sessionStorage.getItem('recipeToken');
  const response=await fetch('/api'+path, {method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data=response.status===204?null:await response.json();
  if(!response.ok) throw new Error(data?.error || 'Erreur réseau');
  return data;
}
// Composant générique utilisé pour les recettes, ingrédients, listes et l'administration.
function DataTable({rows, columns, actions}) {
  const [search,setSearch]=useState('');
  const visible=rows.filter(row=>columns.some(col=>String(row[col.key]??'').toLowerCase().includes(search.toLowerCase())));
  return <div className="table-wrap"><input aria-label="Rechercher" placeholder="Rechercher..." value={search} onChange={e=>setSearch(e.target.value)}/>
    <table><thead><tr>{columns.map(col=><th key={col.key}>{col.label}</th>)}{actions&&<th>Actions</th>}</tr></thead>
      <tbody>{visible.map(row=><tr key={row.id}>{columns.map(col=><td key={col.key}>{col.render?col.render(row):row[col.key]}</td>)}{actions&&<td><div className="actions">{actions(row)}</div></td>}</tr>)}</tbody></table>
    {!visible.length&&<p className="muted">Aucun résultat.</p>}</div>;
}
function Login({onLogin}) {
  const [register,setRegister]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState('');
  async function submit(e){e.preventDefault();setError('');try{
    if(register) await api('/auth/register','POST',{email,password});
    const data=await api('/auth/login','POST',{email,password});
    sessionStorage.setItem('recipeToken',data.token); onLogin(data.user);
  }catch(e){setError(e.message);}}
  return <main className="login panel"><h1>Recipe Manager</h1><p>Vos recettes et vos courses au même endroit.</p>
    <h2>{register?'Créer un compte':'Connexion'}</h2><form onSubmit={submit}>
      <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
      <label>Mot de passe<input type="password" minLength={8} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} required/></label>
      <button>{register?'S’inscrire':'Se connecter'}</button></form>{error&&<p role="alert" className="error">{error}</p>}
      <button className="secondary" onClick={()=>{setRegister(!register);setError('');}}>{register?'Déjà inscrit ?':'Créer un compte'}</button></main>;
}
const recipeColumns = [
  { key: 'title', label: 'Recette' },
  { key: 'description', label: 'Description' },
  {
    key: 'is_public',
    label: 'Visibilite',
    render: row => (
      <span className={row.is_public ? 'public-recipe' : 'private-recipe'}>
        {row.is_public ? 'Publique' : 'Privee'}
      </span>
    )
  }
];
function Recipes({user,run}) {
  const [rows,setRows]=useState([]),[title,setTitle]=useState(''),[description,setDescription]=useState(''),[editing,setEditing]=useState(null),[selected,setSelected]=useState(null);
  const [isPublic,setIsPublic]=useState(false);
  
  async function load(){setRows(await api('/recipes'));}
  useEffect(()=>{run(load);},[]);
  function reset(){setEditing(null);setTitle('');setDescription('');setIsPublic(false);}
  function edit(row){setEditing(row.id);setTitle(row.title);setDescription(row.description);setIsPublic(Boolean(row.is_public));}
  function canEdit(row){return row.owner_id===user.id;}
  async function refreshDetail(id){setSelected(await api('/recipes/'+id));}
  async function submit(e) {
    e.preventDefault();

    await run(async () => {
      const cleanTitle = title.trim();

      if (!cleanTitle) {
        throw new Error('Le titre de la recette est obligatoire.');
      }

      await api(
        editing ? '/recipes/' + editing : '/recipes',
        editing ? 'PUT' : 'POST',
        { title: cleanTitle, description, is_public: isPublic }
      );

      reset();
      await load();

      if (selected) await refreshDetail(selected.id);
    });
  }
  return <section><h2>Recettes</h2><div className="panel"><h3>{editing?'Modifier une recette':'Nouvelle recette'}</h3>
    <form onSubmit={submit}><label>Titre<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <label>Description<textarea maxLength={4000} value={description} onChange={e=>setDescription(e.target.value)}/></label>
      <label className="visibility-option">
  <input
    type="checkbox"
    checked={isPublic}
    onChange={e=>setIsPublic(e.target.checked)}
  />
  Rendre cette recette publique
</label>
<div className="actions"><button>{editing?'Enregistrer':'Ajouter'}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Annuler</button>}</div></form></div>
    <h3>Mes recettes</h3>
<DataTable rows={rows.filter(row=>row.owner_id===user.id)} columns={recipeColumns} actions={r=><><button className="secondary" onClick={()=>run(()=>refreshDetail(r.id))}>Voir</button>{canEdit(r)&&<><button onClick={()=>edit(r)}>Modifier</button><button className="danger" onClick={()=>run(async()=>{if(!confirm('Supprimer cette recette ?'))return;await api('/recipes/'+r.id,'DELETE');if(selected?.id===r.id)setSelected(null);if(editing===r.id)reset();await load();})}>Supprimer</button></>}</>}/>
    <h3>Recettes publiques des autres utilisateurs</h3>
<DataTable
  rows={rows.filter(row=>row.owner_id!==user.id && row.is_public)}
  columns={recipeColumns}
  actions={row=>(
    <button className="secondary"
      onClick={()=>run(()=>refreshDetail(row.id))}>
      Voir
    </button>
  )}
/>
{selected&&<div className="panel"><h3>{selected.title}</h3><p>{selected.description}</p>
    {canEdit(selected) && (
      <RecipeIngredients
        key={selected.id}
        recipe={selected}
        api={api}
        run={run}
        refreshDetail={refreshDetail}
      />
    )}
  <button className="secondary" onClick={()=>setSelected(null)}>Fermer</button></div>}</section>;
}

function App(){
  const [user,setUser]=useState(null),[ready,setReady]=useState(false),[page,setPage]=useState('recipes'),[error,setError]=useState('');
  async function run(fn){setError('');try{await fn();}catch(e){setError(e.message);}}
  useEffect(()=>{if(!sessionStorage.getItem('recipeToken')){setReady(true);return;}api('/auth/me').then(setUser).catch(()=>sessionStorage.removeItem('recipeToken')).finally(()=>setReady(true));},[]);
  async function logout(){await run(()=>api('/auth/logout','POST'));sessionStorage.removeItem('recipeToken');setUser(null);setPage('recipes');setError('');}
  if(!ready)return <main>Chargement...</main>;
  if(!user)return <Login onLogin={setUser}/>;
  return <><header><div className="header-inner"><strong>Recipe Manager</strong><span>{user.email} · {user.role}</span><button className="secondary" onClick={logout}>Déconnexion</button></div></header>
    <main><nav><button className={page==='recipes'?'':'secondary'} onClick={()=>setPage('recipes')}>Recettes</button><button className={page==='ingredients'?'':'secondary'} onClick={()=>setPage('ingredients')}>Ingrédients</button><button
  className={page==='lists'?'':'secondary'}
  onClick={()=>setPage('lists')}
>
  Listes de courses
</button>
{user.role==='admin' && (
  <button
    className={page==='admin'?'':'secondary'}
    onClick={()=>setPage('admin')}
  >
    Administration
  </button>
)}
</nav>
    {error&&<p className="error" role="alert">{error}</p>}
    {page==='recipes'&&<Recipes user={user} run={run}/>}
    {page==='ingredients'&&<Ingredients api={api} run={run} DataTable={DataTable}/>}
    {page==='lists'&&<ShoppingLists api={api} run={run} DataTable={DataTable} user={user}/>}
    {page==='admin' && user.role==='admin' && (
      <Admin api={api} run={run} DataTable={DataTable}/>
    )}
    </main></>;
}
createRoot(document.getElementById('root')).render(<App/>);
