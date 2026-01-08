'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { submitOnboarding } from '@/app/onboarding/actions'

export function OnboardingWizard() {
  const [step, setStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  
  // State for form data
  const [formData, setFormData] = useState({
    full_name: '',
    birth_date: '',
    gender: '',
    location: '',
    role: 'seeker',
    budget_min: '',
    budget_max: '',
    bio: ''
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleNext = () => {
    // Basic validation per step
    if (step === 1) {
      if (!formData.full_name || !formData.birth_date || !formData.gender || !formData.location) {
        setError('Por favor completa todos los campos requeridos.')
        return
      }
    }
    if (step === 2) {
      if (!formData.role) {
         setError('Por favor selecciona un rol.')
         return
      }
      // Budget validation could be stricter
    }
    
    setError(null)
    setStep(prev => prev + 1)
  }

  const handleBack = () => {
    setStep(prev => prev - 1)
    setError(null)
  }

  const handleSubmit = async () => {
    if (!formData.bio) {
        setError('Por favor escribe una breve biografía.')
        return
    }

    setIsLoading(true)
    setError(null)

    const data = new FormData()
    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value)
    })

    const result = await submitOnboarding(data)
    if (result?.error) {
      setError(result.error)
      setIsLoading(false)
    }
    // Redirect handles success
  }

  return (
    <div className="max-w-md w-full mx-auto p-4">
      <div className="mb-8 flex justify-between items-center px-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
              ${step >= i ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}
              transition-colors duration-300
            `}>
              {i}
            </div>
            {i < 3 && (
              <div className={`w-12 h-1 ${step > i ? 'bg-blue-600' : 'bg-gray-200'} mx-2 transition-colors duration-300`} />
            )}
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {step === 1 && "Información Básica"}
            {step === 2 && "Preferencias"}
            {step === 3 && "Sobre Ti"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <Input 
                label="Nombre Completo" 
                name="full_name" 
                placeholder="Juan Pérez"
                value={formData.full_name} 
                onChange={handleChange}
              />
              <Input 
                label="Fecha de Nacimiento" 
                name="birth_date" 
                type="date" 
                value={formData.birth_date} 
                onChange={handleChange}
              />
              <Select 
                label="Género" 
                name="gender" 
                value={formData.gender} 
                onChange={handleChange}
                options={[
                  { value: 'male', label: 'Hombre' },
                  { value: 'female', label: 'Mujer' },
                  { value: 'other', label: 'Otro' }
                ]}
              />
              <Input 
                label="Ubicación (Ciudad)" 
                name="location" 
                placeholder="Madrid, España"
                value={formData.location} 
                onChange={handleChange}
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Soy...</label>
                <div className="grid grid-cols-2 gap-2">
                   <button
                     type="button"
                     onClick={() => setFormData({...formData, role: 'seeker'})}
                     className={`p-3 rounded-xl border text-sm font-medium transition-all ${formData.role === 'seeker' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                   >
                     Busco Habitación
                   </button>
                   <button
                     type="button"
                     onClick={() => setFormData({...formData, role: 'offerer'})}
                     className={`p-3 rounded-xl border text-sm font-medium transition-all ${formData.role === 'offerer' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                   >
                     Ofrezco Habitación
                   </button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <Input 
                  label="Presupuesto Mín (€)" 
                  name="budget_min" 
                  type="number" 
                  placeholder="300"
                  value={formData.budget_min} 
                  onChange={handleChange}
                />
                <Input 
                  label="Presupuesto Máx (€)" 
                  name="budget_max" 
                  type="number" 
                  placeholder="800"
                  value={formData.budget_max} 
                  onChange={handleChange}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <Textarea 
                label="Biografía" 
                name="bio" 
                placeholder="Cuéntanos sobre ti, tus hobbies y qué estás buscando..."
                className="min-h-[150px]"
                value={formData.bio} 
                onChange={handleChange}
              />
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-between gap-4">
          {step > 1 ? (
            <Button variant="outline" onClick={handleBack} disabled={isLoading}>
              Atrás
            </Button>
          ) : (
            <div /> // Spacer
          )}
          
          {step < 3 ? (
            <Button onClick={handleNext}>
              Siguiente
            </Button>
          ) : (
            <Button onClick={handleSubmit} isLoading={isLoading}>
              Completar Perfil
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  )
}
