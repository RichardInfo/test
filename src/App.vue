<script setup>
import EditableTable from './EditableTable.vue'
import { ref } from 'vue'
import '@gouvfr/dsfr/dist/dsfr.min.css';




//import "tailwindcss";

const initialData = ref([
  { name: 'Alice', age: 30, active: true, birthdate: '2020-06-01', deathdate: '2020-06-01' },
  { name: 'Jean', age: 30, active: true, birthdate: '', deathdate: '' },
  { name: 'Bob', age: 25, active: false, birthdate: '2020-06-01', deathdate: '2020-06-01' }
])

const columns = {
  name: {
    label: 'Nom',
    type: 'text',
    modifiable: (key, row, index, allRows, data)=>index==allRows.length-1,
    required: true,
    default: '',
    placeholder: 'Entrez un nom',
    addErrorMessage: (key, row, index, allRows, data, errorList) => {
      if (!row[key] || row[key].length < 2) {
        errorList.push(`Le nom doit comporter au moins 2 caractères (ligne ${index + 1}).`)
      }
    }
  },
  age: {
    label: 'Âge',
    type: 'number',
    modifiable: true,
    required: true,
    default: 18,
    min: 16,
    max: 99,
    placeholder: 'ex: 30',
    addErrorMessage: (key, row, index, allRows, data, errorList) => {
      if (row[key] < 16 || row[key] > 99) {
        errorList.push(`L'âge doit être entre 16 et 99 (ligne ${index + 1}).`)
      }
    }
  },
  birthdate: {
    label: 'Date de naissance',
    type: 'date',
    modifiable: (key, row, index, allRows, data)=>index==allRows.length-1,
    required: false,
    default: (key, row, index, allRows, data) => {return index==0 ? new Date(): allRows[index-1]['deathdate']? allRows[index-1]['deathdate'] :new Date() ;},
    min: () => new Date('2020-01-01'),
    max: () => new Date('2030-12-31'),
    placeholder: 'YYYY-MM-DD',
    addErrorMessage: (key, row, index, allRows, data, errorList) => {
      if (new Date(row[key]) > new Date()) {
        errorList.push(`La date de naissance ne peut pas être dans le futur (ligne ${index + 1}).`)
      }
    }
  },
  deathdate: {
    label: 'Date de décès',
    type: 'date',
    modifiable: true,
    required: false,
    default: () => new Date('2020-01-01'),
    min: (key, row) => new Date(row.birthdate),
    max: () => new Date('2030-12-31'),
    placeholder: 'YYYY-MM-DD',
    addErrorMessage: (key, row, index, allRows, data, errorList) => {
      if (row[key] && new Date(row[key]) < new Date(row['birthdate'])) {
        errorList.push(`La date de décès ne peut pas être avant la date de naissance (ligne ${index + 1}).`)
      }
    }
  },
  active: {
    label: 'Actif',
    type: 'boolean',
    modifiable: true,
    default: false
  }
}

const formData = ref(initialData)

const handleEdit = (event, row, index) => {
  console.log("Edit action triggered for row:", row, "at index:", index)
}

const handleDelete = (event, row, index) => {
  console.log("Delete action triggered for row:", row, "at index:", index)
}

// Définition de la fonction isDeletable
const isDeletable = (row, index, allRows, data) => {
  // Exemple de logique : suppression possible si l'utilisateur a plus de 18 ans
  return index==allRows.length-1;
}

const actions = [
  {
    icon: 'fr-icon-eye-line',
    onClick: handleEdit,
    tooltip: 'Modifier',
    isDisable: (row,index,editableData, data) => { return index!=data.length-1}
  },
  {
    icon: 'fr-icon-checkbox-circle-line ',
    onClick: handleDelete,
    tooltip: 'Supprimer',
    isDisable: true
  }
]
let isValide;
const handleSubmit = () => {
  console.log(formData.value)
  console.log(isValide)
  //console.log("isValide ",isValide)
}
const test = (e) => {
  isValide=e;
  //console.log("test ",e)
}
let toggleval=true
const toogle = (e) => {
  toggleval=!toggleval;
  //console.log("test ",e)
}

function toggleColumns(){


}

</script>

<template>
  <form @submit.prevent="handleSubmit">
    <EditableTable
      v-model="formData"
      :columns="columns"
      :actions="actions"
      :is-deletable="isDeletable"
      caption="Liste des utilisateurs"
      caption-position="top"
      @update:allTabValide="test"
    />

    <button type="submit" class="btn-submit">Submit</button>
    <!-- <button @click="toggle" class="btn-submit">toogle modification</button> -->
  </form>
</template>
