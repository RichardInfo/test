<template ">
  <div class="fr-table fr-table--bordered" id="editable-table">
    <div class="fr-table__wrapper">
      <div class="fr-table__container">
        <div class="fr-table__content">
          <table>
            <caption>{{ caption }}</caption>
            <thead>
              <tr>
                <th>#</th>
                <th v-for="(key, index) in columnsKeys" :key="index">
                  {{ columns[key]?.label || key }}
                  <span
                    v-if="isColumnRequired(key)"
                    title="Champ requis"
                  >*</span>
                </th>
                <th v-if="hasActions" class="fr-cell--fixed fr-cell--action">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rowIndex) in wrappedData" :key="rowIndex">
                <td>{{ rowIndex + 1 }}</td>
                <td v-for="(key, colIndex) in columnsKeys" :key="colIndex">
                  <template v-if="row[key].isModifiable">
                    <div :class="['fr-input-group', row[key].isRequired && !row[key].isValid ? 'fr-input-group--error' : '']">
                      <label class="fr-label fr-sr-only" :for="`input-${rowIndex}-${key}`">
                        {{ columns[key]?.label || key }}
                      </label>

                      <template v-if="getType(row[key].value, key) === 'boolean'">
                        <input
                          type="checkbox"
                          v-model="row[key].value"
                          :id="`input-${rowIndex}-${key}`"
                          :style="{ 'min-width': '5em', 'max-width': '12.5em' }"
                          @change="updateModelValue()"
                        />
                      </template>

                      <template v-else-if="getType(row[key].value, key) === 'date'">
                        <input
                          class="fr-input"
                          :class="{ 'fr-input--error': row[key].isRequired && !row[key].isValid }"
                          type="date"
                          :id="`input-${rowIndex}-${key}`"
                          :value="row[key].value ? formatDateForInput(row[key].value) : ''"
                          @input="(e:Event) => {
                            const target = e.target as HTMLInputElement;
                            row[key].value = target.value === '' ? null : new Date(target.value);
                            validateField(rowIndex, key);
                            updateModelValue();
                            addAllErrorMessage();
                          }"
                          @blur="(e:Event) => {
                            const target = e.target as HTMLInputElement;
                            row[key].value = target.value === '' ? null : new Date(target.value);
                            validateField(rowIndex, key);
                            updateModelValue();
                            addAllErrorMessage();
                          }"
                         
                          :min="formatDateForInput(getMinValue(key, unwrapRow(row), rowIndex, wrappedData,modelValue))"
                          :max="formatDateForInput(getMaxValue(key, unwrapRow(row), rowIndex, wrappedData,modelValue))"
                          :placeholder="getPlaceholder(key) || 'JJ/MM/AAAA'"
                          :required="row[key].isRequired"
                          :style="{ 'min-width': '5em' }"
                          
                        />
                      </template>

                      <template v-else>
                        <input
                          :type="getType(row[key].value, key)"
                          v-model="row[key].value"
                          :id="`input-${rowIndex}-${key}`"
                          :class="['fr-input', row[key].isRequired && !row[key].isValid ? 'fr-input--error' : '']"
                          @input="() => {
                            validateField(rowIndex, key);
                            updateModelValue();
                            addAllErrorMessage();
                          }"
                          :min="getMinValue(key, unwrapRow(row), rowIndex, wrappedData,modelValue)"
                          :max="getMaxValue(key, unwrapRow(row), rowIndex, wrappedData,modelValue)"
                          :placeholder="getPlaceholder(key)"
                          :required="row[key].isRequired"
                          :style="{ 'min-width': '5em' }"
                        />
                      </template>

                      <p
                        v-if="row[key].isRequired && !row[key].value"
                        class="fr-error-text"
                        :id="`error-${rowIndex}-${key}`"
                      >
                        Ce champ est requis.
                      </p>

                      <p
                      v-else-if="!row[key].isValid"
                        class="fr-error-text"
                        :id="`error-${rowIndex}-${key}`"
                      >
                        Ce champ est invalide.
                      </p>
                    </div>
                  </template>
                  <template v-else>
                    <span>{{ row[key].value? displayValue(row[key].value): noDataText}}</span>
                  </template>
                </td>
                
                <th v-if="hasActions || isDeletableComputed" class="fr-cell--fixed fr-cell--action">
                  <div class="flex">
                    <button
                      v-for="(action, actionIndex) in actions"
                      :key="actionIndex"
                      :disabled="isDisable(action, unwrapRow(row), rowIndex)"
                      @click="(event) => action.onClick(event, unwrapRow(row), rowIndex)"
                      :class="['fr-btn fr-btn--tertiary-no-outline fr-mb-0 fr-mx-1v', action.icon]"
                      :title="action.tooltip"
                    />
                    <button
                      v-if="isDeletableComputed && canDeleteRow(row, rowIndex)"
                      @click="() => deleteRow(rowIndex)"
                      class="fr-btn fr-btn--tertiary-no-outline fr-mb-0 fr-mx-1v fr-icon-delete-line"
                      title="Supprimer"
                    />
                  </div>
                </th>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
    <ul>
      <li class="fr-error-text" v-for="(error, index) in errorList" :key="index">{{ error }}</li>
    </ul>
    <button @click="addRow" class="fr-btn" :disabled="!isTableCoherent">+ Ajouter une ligne</button>
  </div>
</template>

<script lang="ts">
import { PropType } from 'vue'
// Types pour les colonnes
type ColumnTypes = 'text' | 'number' | 'boolean' | 'date' | 'select' | 'textarea'

// Type pour les valeurs possibles dans les cellules
type CellValue = string | number | boolean | Date | null

// Type pour une fonction callback qui peut accéder à la ligne, l'index, etc.
type ContextCallback<T = any> = (
  key: string,
  row: Record<string, CellValue>,
  index: number,
  allRows: Record<string, CellValue>[],
  data: Record<string, CellValue>[],
) => any

// Type pour les erreurs
type ErrorCallback = (
  key: string,
  row: Record<string, CellValue>,
  index: number,
  allRows: Record<string, CellValue>[],
  data: any,
  errorList: string[]
) => void

// Type pour une colonne
interface ColumnDefinition {
  label: string
  type: ColumnTypes
  modifiable: boolean | ContextCallback<boolean>
  required?: boolean
  default?: CellValue | (() => CellValue)
  placeholder?: string
  min?: number | Date | string | ContextCallback<number | Date | string>
  max?: number | Date | string | ContextCallback<number | Date | string>
  options?: Array<{ value: string | number, label: string }>
  addErrorMessage?: ErrorCallback
}

// Type pour les colonnes
interface Columns {
  [key: string]: ColumnDefinition
}

// Type pour une action
interface Action {
  icon: string
  onClick: (event: Event, row: Record<string, CellValue>, index: number) => void
  tooltip?: string 
  isDisable?: boolean | ((row: Record<string, CellValue>, index: number, wrappedData: Record<string, CellValue>[], data: any) => boolean)
}
export default {
  name: 'EditableTable',
  allTabValide: {
    default: true
  },
  props: {
    modelValue: {
    type: Array as PropType<Record<string, CellValue>[]>,
    required: true,
    validator: (value: any) => {
      if (!Array.isArray(value)) {
        console.error('[EditableTable] modelValue must be an array')
        return false
      }
      return true
    }
  },
  columns: {
    type: Object as PropType<Columns>,
    required: true,
    validator: (value: any) => {
      if (!value || typeof value !== 'object') {
        console.error('[EditableTable] columns must be an object')
        return false
      }
      
      // Vérifier que chaque colonne a au moins un label et un type
      for (const key in value) {
        const column = value[key]
        if (!column.label) {
          console.error(`[EditableTable] Column '${key}' must have a label`)
          return false
        }
        if (!column.type) {
          console.error(`[EditableTable] Column '${key}' must have a type`)
          return false
        }
        if (!['text', 'number', 'boolean', 'date', 'select', 'textarea'].includes(column.type)) {
          console.error(`[EditableTable] Column '${key}' has invalid type: ${column.type}`)
          return false
        }
        if (column.type === 'select' && (!column.options || !Array.isArray(column.options) || column.options.length === 0)) {
          console.error(`[EditableTable] Column '${key}' of type 'select' must have non-empty options array`)
          return false
        }
      }
      return true
    }
  },
  actions: {
    type: Array as PropType<Action[]>,
    default: () => [],
    validator: (value: any) => {
      if (!Array.isArray(value)) {
        console.error('[EditableTable] actions must be an array')
        return false
      }
      
      // Vérifier que chaque action a au moins une icône et un gestionnaire d'événements
      for (let i = 0; i < value.length; i++) {
        const action = value[i]
        if (!action.icon) {
          console.error(`[EditableTable] Action at index ${i} must have an icon`)
          return false
        }
        if (!action.onClick || typeof action.onClick !== 'function') {
          console.error(`[EditableTable] Action at index ${i} must have an onClick function`)
          return false
        }
      }
      return true
    }
  },
  isDeletable: {
    type: Function as PropType<(row: Record<string, CellValue>, index: number, allRows: Record<string, CellValue>[], data: any) => boolean>,
    default: () => true
  },
  caption: {
    type: String,
    default: ''
  },
  captionPosition: {
    type: String as PropType<'top' | 'bottom'>,
    default: 'top',
    validator: (value: string) => {
      if (!['top', 'bottom'].includes(value)) {
        console.error('[EditableTable] captionPosition must be either "top" or "bottom"')
        return false
      }
      return true
    }
  },
  canAddRow: {
    type: Boolean,
    default: true
  },
  minRows: {
    type: Number,
    default: 0,
    validator: (value: number) => {
      if (value < 0) {
        console.error('[EditableTable] minRows cannot be negative')
        return false
      }
      return true
    }
  },
  maxRows: {
    type: Number,
    default: Infinity,
    validator: (value: number) => {
      if (value <= 0) {
        console.error('[EditableTable] maxRows must be positive')
        return false
      }
      return true
    }
  },
  validateOnMount: {
    type: Boolean,
    default: true
  },
  validateOnChange: {
    type: Boolean,
    default: true
  },
  cellClass: {
    type: [String, Object, Function] as PropType<string | object | ((key: string, row: Record<string, CellValue>, index: number) => string | object)>,
    default: ''
  },
  rowClass: {
    type: [String, Object, Function] as PropType<string | object | ((row: Record<string, CellValue>, index: number) => string | object)>,
    default: ''
  },
  showErrorSummary: {
    type: Boolean,
    default: true
  },
  errorClass: {
    type: String,
    default: 'fr-alert fr-alert--error'
  },
  tableClass: {
    type: String,
    default: 'fr-table'
  },
  addRowButtonText: {
    type: String,
    default: 'Ajouter une ligne'
  },
  addRowButtonClass: {
    type: String,
    default: 'fr-btn fr-btn--sm fr-btn--secondary fr-icon-xs fr-icon-add-line fr-btn--icon-left'
  },
  deleteRowButtonLabel: {
    type: String,
    default: 'Supprimer'
  },
  noDataText: {
    type: String,
    default: 'N/R'
  }
  },
  
  data() {
    return {
      wrappedData: this.wrapWithModifiable(this.modelValue),
      errorList: []
    }
  },
  
  computed: {
    columnsKeys() {
      return Object.keys(this.columns)
    },
    
    hasActions() {
      return this.actions.length > 0
    },
    
    isDeletableComputed() {
      return typeof this.isDeletable === 'boolean' ? this.isDeletable : true
    },
    
    // Computed property to check table coherence
    isTableCoherent() {
      return this.wrappedData.every(row => 
        Object.keys(row).every(key => !row[key].isRequired || row[key].isValid)
      ) && this.errorList.length === 0
    }
  },
  
  watch: {
    // Deep watch to update when wrappedData changes
    wrappedData: {
      handler(newValue) {
        if (this.isTableCoherent) {
          this.updateModifiability();
          this.updateModelValue();
        }
      },
      deep: true
    }
  },
  
  methods: {
    /**
     * Vérifie si une ligne peut être supprimée
     * @param {Object} row - Ligne à vérifier
     * @param {Number} index - Index de la ligne
     * @returns {Boolean} - True si la ligne peut être supprimée
     */
    canDeleteRow(row, index) {
      if (typeof this.isDeletable === 'function') {
        return this.isDeletable(this.unwrapRow(row), index, this.unwrapModifiable(this.wrappedData), this.modelValue)
      }
      return this.isDeletable
    },
    
    /**
     * Supprime une ligne du tableau
     * @param {Number} index - Index de la ligne à supprimer
     */
    deleteRow(index) {
      this.wrappedData.splice(index, 1)
      this.updateModelValue()
    },
    
    /**
     * Vérifie si une action est désactivée
     * @param {Object} action - Action à vérifier
     * @param {Object} row - Ligne concernée
     * @param {Number} index - Index de la ligne
     * @returns {Boolean} - True si l'action est désactivée
     */
    isDisable(action, row, index) {
      if (!action) return false
      if (typeof action.isDisable === 'function') {
        return action.isDisable(row, index, this.wrappedData, this.modelValue)
      }
      return action.isDisable ?? true
    },
    
    /**
     * Validation globale du tableau
     * Vérifie les erreurs et les ajoute à la liste des erreurs
     */
    addAllErrorMessage() {
      this.errorList = [] // Clear previous errors
      const allRows = this.unwrapModifiable(this.wrappedData)
      const fullData = this.data || this.modelValue
      
      this.wrappedData.forEach((row, rowIndex) => {
        for (const key in row) {
          const columnConfig = this.columns[key]
          if (columnConfig && columnConfig.addErrorMessage) {
            const prevsize=this.errorList.length
            columnConfig.addErrorMessage(key, this.unwrapRow(row), rowIndex, allRows, fullData, this.errorList)
            if(this.errorList.length!=prevsize
            ){
              row[key].isValid=false

            }
          }
        }
      })
      this.allTabValide=this.errorList.length==0;
      this.$emit('update:allTabValide',this.allTabValide);
    },
    
    /**
     * Émet la valeur mise à jour au composant parent
     */
    updateModelValue() {
      this.$emit('update:modelValue', this.unwrapModifiable(this.wrappedData))
    },
    
    /**
     * Détermine le type d'une valeur
     * @param {*} value - Valeur à typer
     * @param {String} key - Clé de la colonne
     * @returns {String} - Type à utiliser pour l'input
     */
    getType(value, key) {
      const explicitType = this.columns[key]?.type
      if (explicitType) return explicitType
      if (typeof value === 'number') return 'number'
      if (typeof value === 'boolean') return 'boolean'
      if (this.isDate(value)) return 'date'
      return 'text'
    },
    
/**
 * Vérifie si une valeur est une date valide
 * @param {*} val - Valeur à vérifier
 * @returns {Boolean} - True si c'est une date valide
 */
isDate(val) {
  // Vérifie d'abord si c'est une instance de Date
  if (val instanceof Date) {
    // Vérifie si la date est valide (pas NaN)
    return !isNaN(val.getTime());
  }
  return false;
},
    
    /**
     * Affiche une valeur formatée selon son type
     * @param {*} value - Valeur à afficher
     * @param {String} key - Clé de la colonne
     * @returns {String} - Valeur formatée pour l'affichage
     */
    displayValue(value, key=undefined) {
      if (this.getType(value, key) === 'date') {
        return value ? this.formatDateForInput(value) : "Non défini"
      }
      return value
    },
    
    /**
     * Formate une date pour l'input HTML
     * @param {Date|String} value - Date à formatter
     * @returns {String} - Date au format YYYY-MM-DD
     */
    formatDateForInput(value) {
      if (!value) return ''
      if(value instanceof Date && isNaN((new Date(value)).getTime())){
        return this.noDataText
      }
      const date = new Date(value)
      return date.toISOString().split('T')[0]
    },
    
    /**
     * Récupère le placeholder d'une colonne
     * @param {String} key - Clé de la colonne
     * @returns {String} - Placeholder à utiliser
     */
    getPlaceholder(key) {
      const col = this.columns[key]
      return typeof col?.placeholder === 'function' ? col.placeholder(key) : col?.placeholder ?? ''
    },
    
    /**
     * Déplie une ligne avec ses valeurs modifiables
     * @param {Object} wrappedRow - Ligne avec structure modifiable
     * @returns {Object} - Objet plat avec les valeurs
     */
    unwrapRow(wrappedRow) {
      const row = {}
      for (const key in wrappedRow) {
        if( this.isDate(wrappedRow[key].value)){
          //row[key] = useDateFormat(wrappedRow[key].value,'YYYY-MM-DD (ddd)', { locales: 'fr-FR' })
           row[key] =  wrappedRow[key].value.toISOString().split('T')[0];
        }
        else{
          row[key] = wrappedRow[key].value
        }
      
      }
      return row
    },
    
    /**
     * Déplie toutes les données modifiables
     * @param {Array} data - Données avec structure modifiable
     * @returns {Array} - Tableau d'objets plats
     */
    unwrapModifiable(data) {
      return data.map(row => this.unwrapRow(row))
    },
    
    /**
     * Valide un champ spécifique
     * @param {Number} rowIndex - Index de la ligne
     * @param {String} key - Clé du champ
     */
    validateField(rowIndex, key) {
      const field = this.wrappedData[rowIndex][key]
      if (field.isRequired) {
        field.isValid = field.value !== '' && field.value !== null
      }
    },
    
    /**
     * Détermine si un champ est modifiable
     * @param {String} key - Clé du champ
     * @param {Object} row - Ligne concernée
     * @param {Number} index - Index de la ligne
     * @param {Array} allRows - Toutes les lignes
     * @param {Array} data - Données complètes
     * @returns {Boolean} - True si le champ est modifiable
     */
    isFieldModifiable(key, row, index, allRows, data) {
      const col = this.columns[key]
      if (!col?.modifiable) return false
      return typeof col.modifiable === 'function' ? col.modifiable(key, row, index, allRows, data) : col.modifiable
    },
    
    /**
     * Détermine si un champ est requis
     * @param {String} key - Clé du champ
     * @param {Object} row - Ligne concernée
     * @param {Number} index - Index de la ligne
     * @param {Array} allRows - Toutes les lignes
     * @param {Array} data - Données complètes
     * @returns {Boolean} - True si le champ est requis
     */
    isFieldRequired(key, row, index, allRows, data) {
      const col = this.columns[key]
      if (!col?.required) return false
      return typeof col.required === 'function' ? col.required(key, row, index, allRows, data) : col.required
    },
    
    /**
     * Obtient la valeur par défaut d'un champ
     * @param {String} key - Clé du champ
     * @param {Object} row - Ligne concernée
     * @param {Number} index - Index de la ligne
     * @param {Array} allRows - Toutes les lignes
     * @param {Array} data - Données complètes
     * @returns {*} - Valeur par défaut
     */
    getDefaultValue(key, row, index, allRows, data) {
      const col = this.columns[key]
      return typeof col?.default === 'function' ? col.default(key, row, index, allRows, data) : col?.default ?? ''
    },
    
    /**
     * Obtient la valeur minimale d'un champ
     * @param {String} key - Clé du champ
     * @param {Object} row - Ligne concernée
     * @param {Number} index - Index de la ligne
     * @param {Array} allRows - Toutes les lignes
     * @param {Array} data - Données complètes
     * @returns {*} - Valeur minimale
     */
    getMinValue(key, row, index, allRows, data) {
      const col = this.columns[key]
      if (!col?.min) return undefined
      return typeof col.min === 'function' ? col.min(key, row, index, allRows, data) : col.min
    },
    
    /**
     * Obtient la valeur maximale d'un champ
     * @param {String} key - Clé du champ
     * @param {Object} row - Ligne concernée
     * @param {Number} index - Index de la ligne
     * @param {Array} allRows - Toutes les lignes
     * @param {Array} data - Données complètes
     * @returns {*} - Valeur maximale
     */
    getMaxValue(key, row, index, allRows, data) {
      const col = this.columns[key]
      if (!col?.max) return undefined
      return typeof col.max === 'function' ? col.max(key, row, index, allRows, data) : col.max
    },
    
    /**
     * Détermine si une colonne est obligatoire pour au moins une ligne
     * @param {String} key - Clé de la colonne
     * @returns {Boolean} - True si la colonne est requise
     */
    isColumnRequired(key) {
      const col = this.columns[key]
      if (!col?.required) return false
      const allRows = this.unwrapModifiable(this.wrappedData)
      const fullData = this.modelValue
      return typeof col.required === 'function'
        ? this.wrappedData.some((row, index) => col.required(key, this.unwrapRow(row), index, allRows, fullData))
        : true
    },
    
    /**
     * Met à jour les états de modifiabilité de tous les champs
     */
    updateModifiability() {
      const allRows = this.unwrapModifiable(this.wrappedData)
      const fullData = this.data || this.modelValue
      
      this.wrappedData.forEach((row, rowIndex) => {
        const rawRow = this.unwrapRow(row)
        for (const key in row) {
          
          row[key].isModifiable = this.isFieldModifiable(key, rawRow, rowIndex, allRows, fullData)
          row[key].isRequired = this.isFieldRequired(key, rawRow, rowIndex, allRows, fullData)
          row[key].isValid = !row[key].isRequired || row[key].value !== '' || (row[key].isRequired && row[key].value !== '')
        }
      })
    },
    
    /**
     * Ajoute une nouvelle ligne au tableau
     */
    addRow() {
      if (!this.isTableCoherent) return
      
      const newRow = {}
      const allRows = this.unwrapModifiable(this.wrappedData)
      const fullData = this.data || this.modelValue
      
      this.columnsKeys.forEach(key => {
        const defaultVal = this.getDefaultValue(key, {}, this.wrappedData.length, allRows, fullData)
        newRow[key] = {
          value: defaultVal,
          isModifiable: this.isFieldModifiable(key, {}, this.wrappedData.length, allRows, fullData),
          isRequired: this.isFieldRequired(key, {}, this.wrappedData.length, allRows, fullData),
          isValid: !this.isFieldRequired(key, {}, this.wrappedData.length, allRows, fullData) || defaultVal !== ''
        }
      })
      
      this.wrappedData.push(newRow)
      this.updateModifiability()
      this.updateModelValue() // Update the parent whenever a row is added
      this.addAllErrorMessage()
    },
    
    /**
     * Enveloppe les données brutes dans une structure modifiable
     * @param {Array} data - Données brutes
     * @returns {Array} - Données avec structure modifiable
     */
    wrapWithModifiable(data) {
      return data.map((row, rowIndex) => {
        const wrappedRow = {}
        const allRows = [...data]
        const fullData = this.data || data
        
        for (const key in this.columns) {
          const value = row[key] ?? this.getDefaultValue(key, row, rowIndex, allRows, fullData)
          
          wrappedRow[key] = {
            value,
            isModifiable: this.isFieldModifiable(key, row, rowIndex, allRows, fullData),
            isRequired: this.isFieldRequired(key, row, rowIndex, allRows, fullData),
            isValid: !this.isFieldRequired(key, row, rowIndex, allRows, fullData) || value !== '' || value !== null || (this.isFieldRequired(key, row, rowIndex, allRows, fullData) && value == '')
          }
        }
        return wrappedRow
      })
    }
  },
  
  created() {
    // Initialize component data
    this.updateModifiability()
  }
}
</script>